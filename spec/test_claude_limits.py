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


# "Build queue: see Claude running low before a limit is near": the stream's rate_limit_event has no figure until a
# limit is close, so the runner also asks `claude -p /usage`, which costs no tokens, at most every ten minutes.
USAGE_TEXT = (pathlib.Path(__file__).parent / "fixtures/claude-usage-command.txt").read_text()   # recorded 2026-12-24
AT = 1_798_087_200 - 3 * 3600      # 2026-12-24T11:40+10:00, an hour after the session started


def fake_usage(text):
    calls = []
    def run(argv):
        calls.append(argv)
        return json.dumps({"type": "result", "subtype": "success", "result": text})
    return run, calls


def test_the_usage_commands_text_becomes_both_windows_with_their_reset_times():
    windows = limits.parse_usage(USAGE_TEXT, AT)
    assert windows == {"five_hour": {"utilization": 0.35, "resetsAt": 1_798_087_200},     # Dec 24 at 2:40pm Brisbane
                       "seven_day": {"utilization": 0.2, "resetsAt": 1_798_606_800}}      # Dec 30 at 3pm Brisbane


def test_a_recorded_figure_turns_claude_running_low_before_the_stream_says_anything(tmp_path):
    import work_order
    path = tmp_path / "usage.json"
    limits.record([event("five_hour", None)], path, AT)                  # all the stream gives far from a limit
    assert limits.with_limits({"claudeUsageLimit": 30}, AT, path).get("claudeRunningLow") is not True
    run, calls = fake_usage(USAGE_TEXT)
    limits.poll(path, AT, run=run, claude="claude")
    assert calls == [["claude", "-p", "/usage", "--output-format", "json"]]
    low = limits.with_limits({"claudeUsageLimit": 30, "roles": {"review": ["claude"]}}, AT, path)   # 35% used, limit 30%
    assert low["claudeRunningLow"] is True and work_order.agent_for("review", {"work": {}}, low) == "gemini"
    assert limits.with_limits({}, AT, path).get("claudeRunningLow") is not True                    # 80% by default


def test_the_usage_command_runs_at_most_every_ten_minutes_and_a_stream_without_a_figure_keeps_it(tmp_path):
    path = tmp_path / "usage.json"
    run, calls = fake_usage(USAGE_TEXT)
    limits.poll(path, AT, run=run, claude="claude")
    limits.poll(path, AT + 599, run=run, claude="claude")
    limits.record([event("five_hour", None, resets_at=1_798_087_200)], path, AT + 60)
    assert len(calls) == 1 and limits.read(path)["windows"]["five_hour"]["utilization"] == 0.35
    limits.poll(path, AT + 600, run=run, claude="claude")
    assert len(calls) == 2


def test_a_usage_command_that_fails_or_says_nothing_readable_changes_nothing(tmp_path):
    path = tmp_path / "usage.json"
    def broken(argv):
        raise OSError("no claude")
    limits.poll(path, AT, run=broken, claude="claude")
    limits.poll(path, AT + 700, run=fake_usage("Usage is not available")[0], claude="claude")
    limits.poll(path, AT + 1400, run=fake_usage(USAGE_TEXT)[0], claude=None)
    assert limits.read(path) == {"windows": {}}


# "Planner: allow Claude a share of its weekly limit each day".
import datetime as _dt

DAY_CASES = json.loads((pathlib.Path(__file__).parent / "fixtures/day-allowance-cases.json").read_text())["cases"]
FRIDAY = _dt.datetime(2026, 12, 25, 2, tzinfo=_dt.timezone.utc).timestamp()     # noon in Brisbane, day 3
WEEK_RESET = _dt.datetime(2026, 12, 30, 5, tzinfo=_dt.timezone.utc).timestamp()  # Wednesday 3pm in Brisbane


def seconds(iso):
    return _dt.datetime.fromisoformat(iso.replace("Z", "+00:00")).timestamp()


def weekly(tmp_path, used, resets_at=WEEK_RESET):
    path = tmp_path / "usage.json"
    limits.record([event("seven_day", used, resets_at=resets_at)], path, FRIDAY)
    return path


def test_the_days_allowance_is_the_day_of_the_week_times_14_or_the_figure_ben_set_for_today():
    for c in DAY_CASES:
        settings = {"claudeDayAllowance": c["set"]} if c["set"] else {}
        assert limits.day_allowance(settings, seconds(c["now"])) == c["expect"], c


def test_on_friday_claude_counts_as_low_once_the_weekly_figure_passes_42_percent(tmp_path):
    assert limits.with_limits({}, FRIDAY, weekly(tmp_path, 0.43))["claudeRunningLow"] is True
    assert limits.with_limits({}, FRIDAY, weekly(tmp_path, 0.41)).get("claudeRunningLow") is not True


def test_bens_80_percent_on_friday_lets_claude_go_on_until_80(tmp_path):
    bens = {"claudeDayAllowance": {"date": "2026-12-25", "percent": 80}}
    assert limits.with_limits(bens, FRIDAY, weekly(tmp_path, 0.43)).get("claudeRunningLow") is not True
    assert limits.with_limits(bens, FRIDAY, weekly(tmp_path, 0.81))["claudeRunningLow"] is True
    yesterdays = {"claudeDayAllowance": {"date": "2026-12-24", "percent": 80}}
    assert limits.with_limits(yesterdays, FRIDAY, weekly(tmp_path, 0.43))["claudeRunningLow"] is True


def test_with_a_reading_the_day_counts_from_the_weekly_reset_so_wednesday_before_it_is_still_day_7(tmp_path):
    before = _dt.datetime(2026, 12, 23, 0, tzinfo=_dt.timezone.utc).timestamp()      # Wednesday 10am, reset at 3pm
    after = _dt.datetime(2026, 12, 23, 6, tzinfo=_dt.timezone.utc).timestamp()       # Wednesday 4pm
    last_reset = _dt.datetime(2026, 12, 23, 5, tzinfo=_dt.timezone.utc).timestamp()
    assert limits.day_allowance({}, before, week_resets_at=last_reset) == 98
    assert limits.day_allowance({}, after, week_resets_at=last_reset + 7 * 86400) == 14
    assert limits.day_allowance({}, FRIDAY, week_resets_at=WEEK_RESET) == 42
