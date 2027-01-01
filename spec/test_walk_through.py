"""Tests for following a walkthrough on the real screens, with the browser and Gemini faked. Run: python3 -m pytest spec"""

import pathlib, subprocess

import pytest

import walk_shots, walk_through, work_attachments, work_brief, work_prompts, work_take
from agents import contract, gemini

TEXT = "## What to open\nThe plans page.\n## What to do\n1. Press Delete.\n## What you should see\n- No plan is left.\n\nCards checked: a"
TASK = {"id": "t", "title": "Planner: delete a plan/now", "work": {"steps": [], "checks": []}}


class FakeBrowser:
    def __init__(self, fails=()):
        self.acts, self.fails, self.closed = [], fails, False

    def ask(self, command):
        if "look" in command:
            pathlib.Path(command["look"]).write_bytes(b"jpg")
            return {"url": "http://localhost/planner/", "outline": "- button Delete [ref=e5]"}
        self.acts.append(command["act"]["do"])
        return {"error": "not there"} if command["act"]["do"] in self.fails else {}

    def close(self):
        self.closed = True


def answers(*said):
    """A stand-in for Gemini giving each answer in turn; `prompts` holds what it was asked."""
    left, prompts = list(said), []

    def ask(prompt, picture):
        prompts.append(prompt)
        return left.pop(0), 100
    return ask, prompts


def ok(saw="It is there."):
    return {"verdict": "matches", "saw": saw}


def test_each_line_is_followed_in_order_with_a_screenshot_and_the_next_line_is_not_given_away(tmp_path):
    browser, (ask, prompts) = FakeBrowser(), answers(ok(), {"verdict": "more to do", "actions": [{"do": "click", "ref": "e5"}]}, ok(), ok())
    found, tokens = walk_through.walk(TEXT, tmp_path, tmp_path, browser, ask)
    assert [(line, verdict) for _, line, verdict, _ in found] == [("The plans page.", "matches"), ("Press Delete.", "matches"), ("No plan is left.", "matches")]
    assert browser.acts == ["goto", "click"] and browser.closed and tokens == 400
    assert sorted(p.name for p in tmp_path.glob("*.jpg")) == ["1 The plans page.jpg", "2 Press Delete.jpg", "3 No plan is left.jpg"]
    assert "No plan is left." not in prompts[0] and "finished the line \"Press Delete.\"" in prompts[-1]


def test_it_stops_at_the_first_line_that_does_not_match(tmp_path):
    browser, (ask, _) = FakeBrowser(), answers(ok(), {"verdict": "does not match", "saw": "No such button."})
    found, _ = walk_through.walk(TEXT, tmp_path, tmp_path, browser, ask)
    assert len(found) == 2 and found[-1][2:] == ("does not match", "No such button.") and browser.closed


def test_a_line_never_finished_does_not_match_and_a_failed_action_is_told_to_gemini(tmp_path):
    again = {"verdict": "more to do", "actions": [{"do": "click", "ref": "e9"}, {"do": "reload"}]}
    browser, (ask, prompts) = FakeBrowser(fails=("click",)), answers(*[again] * walk_through.TURNS)
    found, _ = walk_through.walk(TEXT, tmp_path, tmp_path, browser, ask)
    assert found[0][2] == "does not match" and "could not be finished" in found[0][3]
    assert "failed: not there" in prompts[1] and "reload" not in browser.acts   # nothing after an action that failed


@pytest.fixture
def tried(monkeypatch, tmp_path):
    monkeypatch.undo()
    monkeypatch.setattr(work_attachments, "drive_roots", lambda: [])
    monkeypatch.setattr(work_brief, "change", lambda folder: (["src/planner/Plans.tsx"], ""))

    def run(walk):
        monkeypatch.setattr(walk_through, "walk", walk)
        return walk_through.try_it(TASK, TEXT, tmp_path, 1, 1)
    run.folder = tmp_path
    return run


def test_a_second_mismatch_reaches_ben_instead_of_stopping_the_work(tried):
    bad = [("What to do", "Press Delete.", "does not match", "No such button.")]
    assert not tried(lambda *a: (bad, 50))[0]["passed"]
    check, shots, _ = walk_through.try_it(TASK, TEXT, tried.folder, 1, 2)
    assert check["passed"] and check["name"] == walk_through.SHOWN and "Does not match the screens: Press Delete. No such button." in shots


def test_a_folder_that_cannot_be_made_is_a_walk_not_run(tried, monkeypatch):
    def full(*a):
        raise OSError("no space")
    monkeypatch.setattr(walk_shots, "folder_for", full)
    check, shots, _ = tried(lambda *a: ([], 0))
    assert check["passed"] and "Nobody has followed" in shots


def test_steps_with_no_heading_that_can_be_read_or_too_many_looks_are_a_walk_not_run(tmp_path, monkeypatch):
    with pytest.raises(walk_through.NotRun):
        walk_through.walk("What to do:\nPress it.", tmp_path, tmp_path, FakeBrowser(), None)
    monkeypatch.setattr(walk_through, "MOST_TURNS", 3)
    ask, _ = answers(ok(), ok(), ok())
    assert len(walk_through.walk(TEXT, tmp_path, tmp_path, FakeBrowser(), ask)[0]) == 3   # the last look finishes it
    ask, _ = answers(ok(), *[{"verdict": "more to do"}] * 3)
    with pytest.raises(walk_through.NotRun):
        walk_through.walk(TEXT, tmp_path, tmp_path, FakeBrowser(), ask)


def test_a_mismatch_fails_the_check_and_says_which_line(tried):
    check, shots, tokens = tried(lambda *a: ([("What to do", "Press Delete.", "does not match", "No such button.")], 50))
    assert not check["passed"] and "Press Delete.: does not match. No such button." in check["output"] and tokens == 50


def test_a_line_that_cannot_be_tried_does_not_fail_but_the_walkthrough_says_so(tried):
    check, shots, _ = tried(lambda *a: ([("What to do", "Sign in.", "cannot be tried here", "It needs Google.")], 50))
    assert check["passed"] and "## Screenshots\nGemini followed 0 of 1 lines" in shots and "Not tried: Sign in. It needs Google." in shots


def test_a_walk_that_could_not_run_passes_and_the_walkthrough_says_nobody_tried_it(tried):
    def down(*a):
        raise walk_through.NotRun("Gemini did not answer")
    check, shots, _ = tried(down)
    assert check["passed"] and "not tried" in check["output"] and "Nobody has followed these steps on the screens yet: Gemini did not answer." in shots


def test_with_nothing_in_the_app_changed_nothing_is_followed(tried, monkeypatch):
    monkeypatch.setattr(work_brief, "change", lambda folder: (["scripts/x.py"], ""))
    check, shots, _ = walk_through.try_it(TASK, TEXT, "x", 1, 1)
    assert check["passed"] and shots == "" and "the app did not change" in check["output"]


def test_the_key_never_shows_when_gemini_fails(monkeypatch):
    def fail(*a):
        raise RuntimeError("bad key made-up-key")
    monkeypatch.setattr(gemini, "gemini_key", lambda: "made-up-key")
    monkeypatch.setattr(gemini, "post", fail)
    monkeypatch.setattr(walk_through.time, "sleep", lambda s: None)
    with pytest.raises(walk_through.NotRun) as said:
        walk_through.ask_gemini("x", b"jpg")
    assert "made-up-key" not in str(said.value)


def test_screenshots_go_in_a_folder_of_their_own_with_its_drive_address(tmp_path, monkeypatch):
    place = walk_shots.folder_for(TASK, 2, 1, tmp_path, roots=[tmp_path])
    assert place == tmp_path / "Claude/walkthroughs/Planner delete a plan now/round 2, try 1" and place.is_dir()
    monkeypatch.setattr(walk_shots.subprocess, "run", lambda *a, **k: subprocess.CompletedProcess(a, 0, "1Abc_d-9\n"))
    assert walk_shots.link("/x/CloudStorage/y") == "https://drive.google.com/drive/folders/1Abc_d-9"


def test_the_tester_is_told_what_did_not_match_when_it_writes_again():
    step = {"role": "test", "agent": "gemini", "result": "failed", "at": "2027-01-01T02:00:00Z"}
    bad = {"name": work_prompts.WALKED, "passed": False, "at": "2027-01-01T01:59:30Z", "output": "- Press Delete.: does not match."}
    task = {**TASK, "work": {"steps": [step], "checks": [bad]}}
    assert "Press Delete.: does not match." in work_prompts.prompt_for("test", task, 1)
    assert "did not match" not in work_prompts.prompt_for("test", TASK, 1)


def test_the_test_step_fails_on_a_mismatch_and_counts_geminis_tokens(monkeypatch, tmp_path):
    task = {**TASK, "work": {"roles": {}, "steps": [{"role": "build", "agent": "qwen", "result": "passed", "at": "a"}], "checks": [], "documents": [], "cost": {}}}

    class Tester:
        def run(self, job):
            return contract.result("gemini", job, TEXT, [contract.check("gemini replied", True)], 0.1, {"geminiTokens": 20})
    for passed in (True, False):
        monkeypatch.setattr(walk_through, "try_it", lambda *a: (contract.check(walk_through.NAME, passed), "\n\n## Screenshots\nhere", 500))
        work, line = work_take.run_step(task, "test", None, lambda name: Tester(), None, tmp_path)
        assert work["steps"][-1]["result"] == ("passed" if passed else "failed") and work["steps"][-1]["geminiTokens"] == 520
        assert [d["body"].endswith("## Screenshots\nhere") for d in work["documents"]] == ([True] if passed else [])
