"""Tests for the standard each kind of document meets. Run: python3 -m pytest spec"""

import pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import document_standards, work_prompts, work_step
from agents import contract
from test_work_runner import BRIEF, REVIEW, WALKTHROUGH, task_like


@pytest.mark.parametrize("kind, body", [("cards", BRIEF), ("walkthrough", WALKTHROUGH), ("build review", REVIEW)])
def test_a_document_as_asked_for_is_offered(kind, body):
    assert document_standards.wrong(kind, body) == ""


@pytest.mark.parametrize("kind, body, why", [
    ("walkthrough", "It works.", "`## What to open`, `## What to do`, `## What you should see`"),
    ("build review", REVIEW + " word" * 700, "at most 700"),
    ("cards", "## Done when\n- x", "does not start with `# Brief`"),
    ("plan", "", "`## What will be done`"),
])
def test_it_says_everything_that_is_wrong(kind, body, why):
    assert why in document_standards.wrong(kind, body)


def test_the_tests_a_brief_gives_are_not_part_of_its_page():
    assert document_standards.wrong("cards", BRIEF + "\n### File: tests/a.test.ts\n" + "word " * 2000) == ""


def test_a_refused_document_is_never_sent_and_its_writer_is_told_why_on_the_next_try():
    task = task_like("Long review")
    job = contract.Job(task="Long review", role="review")
    long = contract.result("claude", job, REVIEW + " word" * 700, [contract.check("claude replied", True)])
    work, ok = work_step.record(task["work"], role="review", agent="claude", result=long, trust=[], attempts=1, round_=1, at="2027-01-01T10:00:00Z")
    assert not ok and work["documents"] == task["work"]["documents"] and document_standards.NAME in work["steps"][-1]["note"]
    again = {**task, "work": work}
    assert "at most 700" in work_prompts.refused(again, "review")
    assert "at most 700" in work_prompts.prompt_for("review", again, 1)
    assert work_prompts.refused(task, "review") == ""
