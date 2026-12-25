"""Tests for the tokens each step records: every model call faked."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_step
from agents import contract

NOW = "2026-12-23T10:00:00Z"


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


def test_a_claude_step_records_its_input_output_and_cache_read_tokens_and_the_cost_counts_only_input_and_output():
    """"Build queue: record input, output and cache-read tokens separately"."""
    split = {"claudeTokens": 1500, "claudeInputTokens": 1200, "claudeOutputTokens": 300, "claudeCacheReadTokens": 1_781_461}
    work, _ = work_step.record(work_step.empty_work(), role="cards", agent="claude", result=result(split, 1500),
                               trust=[], attempts=1, round_=1, at=NOW)
    step = work["steps"][0]
    assert {k: step[k] for k in split} == split
    assert work["cost"] == {"claudeTokens": 1500, "geminiTokens": 0, "qwenMinutes": 0, "qwenTokens": 0}


def test_a_gemini_step_records_its_tokens_so_the_scoreboard_can_count_them():
    """"Planner: the scoreboard shows no tokens for Gemini": the adapter counted them, but no step kept them."""
    work, _ = work_step.record(work_step.empty_work(), role="test", agent="gemini", result=result({"geminiTokens": 4321}, 4321),
                               trust=[], attempts=1, round_=1, at=NOW)
    assert work["steps"][0]["geminiTokens"] == 4321 and work["cost"]["geminiTokens"] == 4321
