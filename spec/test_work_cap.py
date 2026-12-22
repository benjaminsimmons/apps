"""Tests for the Claude monthly cap and the tokens each step records: every model call faked."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_cap, work_step
from agents import contract

NOW = "2026-12-23T10:00:00Z"


def step(at, tokens=None, role="review"):
    s = {"role": role, "agent": "claude", "attempts": 1, "minutes": 1, "result": "passed", "at": at}
    if tokens is not None:
        s["claudeTokens"] = tokens
    return s


def task(*steps, **more):
    return {"id": "t", "title": "T", "work": {"steps": list(steps)}, **more}


def test_this_months_claude_tokens_add_up_each_live_tasks_steps_dated_this_month_in_utc():
    tasks = [task(step("2026-12-01T00:00:00Z", 100), step("2026-12-22T23:00:00Z", 50), step("2026-11-30T23:59:59Z", 999)),
             task(step("2026-12-05T00:00:00Z", 7), step("2026-12-06T00:00:00Z")),
             task(step("2026-12-05T00:00:00Z", 1000), deleted=True), {"id": "x", "title": "no work"}]
    assert work_cap.claude_tokens_this_month(tasks, NOW) == 157


def test_reaching_the_cap_counts_as_claude_running_low_and_no_cap_changes_nothing():
    tasks = [task(step("2026-12-22T00:00:00Z", 26519))]
    assert work_cap.with_cap({"claudeMonthlyCap": 26519}, tasks, NOW)["claudeRunningLow"] is True
    assert work_cap.with_cap({"claudeMonthlyCap": 26520}, tasks, NOW).get("claudeRunningLow") is not True
    assert work_cap.with_cap({}, tasks, NOW) == {}
    assert work_cap.with_cap({"claudeRunningLow": True}, [], NOW)["claudeRunningLow"] is True
    assert work_cap.with_cap({"claudeMonthlyCap": 0}, tasks, NOW).get("claudeRunningLow") is not True   # 0 is no cap, as in the app


def result(cost, tokens):
    job = contract.Job(task="T", role="build")
    return contract.result("x", job, "done", [contract.check("ok", True)], 1.0, cost, tokens)


def test_a_step_records_the_claude_and_qwen_tokens_it_spent_and_the_cost_adds_them_up():
    work = work_step.empty_work()
    work, _ = work_step.record(work, role="review", agent="claude", result=result({"claudeTokens": 26519}, 26519),
                               trust=[], attempts=1, round_=1, at=NOW)
    work, _ = work_step.record(work, role="build", agent="qwen",
                               result=result({"qwenMinutes": 1.15, "qwenTokens": 6406}, 6406),
                               trust=[], attempts=1, round_=1, at=NOW)
    assert work["steps"][0]["claudeTokens"] == 26519 and "qwenTokens" not in work["steps"][0]
    assert work["steps"][1]["qwenTokens"] == 6406 and "claudeTokens" not in work["steps"][1]
    assert work["cost"] == {"claudeTokens": 26519, "geminiTokens": 0, "qwenMinutes": 1.15, "qwenTokens": 6406}
