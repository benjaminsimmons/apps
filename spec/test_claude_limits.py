"""Tests for Claude's 5-hour and weekly limits: the reading each headless run leaves, and Claude counting as running
low once either window is high. Every model call faked. Run: python3 -m pytest spec"""

import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from agents import claude_limits as limits

NOW = 1_766_484_000           # 2026-12-23T10:00:00Z, in unix seconds
LATER = NOW + 3600


def event(kind, utilization, resets_at=LATER, status="allowed"):
    """A rate_limit_event line as `claude -p --output-format stream-json` writes it."""
    return {"type": "rate_limit_event", "rate_limit_info": {
        "status": status, "rateLimitType": kind, "utilization": utilization, "resetsAt": resets_at}}


def test_a_runs_rate_limit_events_become_the_reading_newest_per_window(tmp_path):
    path = tmp_path / "usage.json"
    limits.record([event("five_hour", 0.2), {"type": "assistant"}, event("seven_day", 0.5), event("five_hour", 0.3)],
                  path, NOW)
    reading = json.loads(path.read_text())
    assert reading["windows"] == {"five_hour": {"utilization": 0.3, "resetsAt": LATER},
                                  "seven_day": {"utilization": 0.5, "resetsAt": LATER}}
    assert reading["at"] == NOW


def test_a_run_that_names_one_window_keeps_the_others_last_reading(tmp_path):
    path = tmp_path / "usage.json"
    limits.record([event("seven_day", 0.6)], path, NOW)
    limits.record([event("five_hour", 0.1)], path, NOW + 60)
    assert set(limits.read(path)["windows"]) == {"five_hour", "seven_day"}


def test_a_run_with_no_rate_limit_event_writes_nothing(tmp_path):
    path = tmp_path / "usage.json"
    limits.record([{"type": "result"}], path, NOW)
    assert not path.exists() and limits.read(path) == {"windows": {}}


def test_an_unreadable_reading_counts_as_none(tmp_path):
    path = tmp_path / "usage.json"
    path.write_text("not json")
    assert limits.read(path) == {"windows": {}}


def test_either_window_at_the_limit_is_running_low_and_names_it():
    reading = {"windows": {"five_hour": {"utilization": 0.81, "resetsAt": LATER},
                           "seven_day": {"utilization": 0.4, "resetsAt": LATER}}}
    assert limits.high_windows(reading, NOW) == ["five_hour"]
    weekly = {"windows": {"seven_day": {"utilization": 0.8, "resetsAt": LATER}}}
    assert limits.high_windows(weekly, NOW) == ["seven_day"]
    assert limits.high_windows(reading, NOW, limit=0.9) == []


def test_a_window_that_has_reset_since_its_reading_no_longer_counts():
    reading = {"windows": {"five_hour": {"utilization": 0.99, "resetsAt": NOW - 1}}}
    assert limits.high_windows(reading, NOW) == []


def test_a_refused_request_counts_as_high_whatever_the_utilization():
    path_free = {"windows": {"five_hour": {"utilization": None, "resetsAt": LATER, "status": "rejected"}}}
    assert limits.high_windows(path_free, NOW) == ["five_hour"]


def test_a_high_reading_turns_claude_running_low_on_and_the_monthly_cap_plays_no_part(tmp_path):
    path = tmp_path / "usage.json"
    limits.record([event("seven_day", 0.95)], path, NOW)
    assert limits.with_limits({"roles": {}}, NOW, path)["claudeRunningLow"] is True
    limits.record([event("seven_day", 0.1)], path, NOW)
    assert limits.with_limits({"claudeMonthlyCap": 1}, NOW, path).get("claudeRunningLow") is not True
    assert limits.with_limits({"claudeRunningLow": True}, NOW, tmp_path / "none.json")["claudeRunningLow"] is True


def test_the_agents_page_may_set_the_limit_as_a_percentage(tmp_path):
    path = tmp_path / "usage.json"
    limits.record([event("five_hour", 0.6)], path, NOW)
    assert limits.with_limits({"claudeUsageLimit": 50}, NOW, path)["claudeRunningLow"] is True
    assert limits.with_limits({"claudeUsageLimit": 70}, NOW, path).get("claudeRunningLow") is not True
    assert limits.with_limits({"claudeUsageLimit": "much"}, NOW, path).get("claudeRunningLow") is not True   # 80 then


def test_the_reading_lives_beside_the_runner_log_outside_the_repository():
    assert "apps-runner" in str(limits.USAGE) and limits.USAGE.name == "claude-usage.json"
