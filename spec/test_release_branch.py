"""Tests for releasing a branch to the test site with one command: every command, the clock and the site faked.
Run: python3 -m pytest spec"""

import json, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_branch
from test_release_plan import CHANGELOG

NOTES = {"title": "Planner: copy a list", "tasks": ["Planner: copy a list"], "steps": {"planner": "minor", "platform": "patch"},
         "changes": [{"app": "planner", "text": "Copy a list."}, {"app": "platform", "text": "Faster saving."}]}


class Rig:
    def __init__(self, tmp_path, **answers):
        self.at, self.ran, self.fails = tmp_path, [], answers.pop("fails", None)
        (tmp_path / "changelog.json").write_text(json.dumps(CHANGELOG))
        self.answers = {"git branch --show-current": "copy-list\n", "git status --porcelain": "", "git rev-list --count origin/integration HEAD": "40\n",
                        "git rev-list --count origin/integration": "42\n", "git diff --name-only origin/integration...HEAD": "src/planner/copy.ts\n",
                        "gh pr view copy-list --json url -q .url": "https://example.invalid/pull/9\n",
                        "gh pr view copy-list --json state -q .state": "",
                        "gh pr view copy-list --json mergeCommit -q .mergeCommit.oid": "abc123\n", **answers}

    def run(self, argv, cwd):
        line = " ".join(map(str, argv))
        self.ran.append(line)
        if self.fails and self.fails in line:
            return 1, f"{self.fails} broke"
        return 0, self.answers.get(line, "ok")

    def go(self, notes=NOTES, really=True, live=lambda build: True, guides=(True, "Nothing to fix."), checked=""):
        self.reviewed, self.emails = [], []
        return release_branch.release(notes, checkout=self.at, repo=self.at, run=self.run, clock=lambda: "2026-12-30T10:00:00+10:00",
                                      live=live, really=really, checked=checked,
                                      review=lambda checkout: self.reviewed.append(checkout) or guides,
                                      email=lambda *said: self.emails.append(said) or "emailed Ben")

    def did(self, start):
        return [line for line in self.ran if line.startswith(start)]


def test_it_checks_commits_the_change_log_last_merges_attaches_the_tool_and_waits_for_the_site(tmp_path):
    rig = Rig(tmp_path)
    ok, said = rig.go()
    assert ok, said
    entry = json.loads((tmp_path / "changelog.json").read_text())["releases"][0]
    assert (entry["build"], entry["versions"]) == (42, {"planner": "1.35.0", "platform": "1.9.3"})
    order = [next(i for i, line in enumerate(rig.ran) if line.startswith(s)) for s in
             ("npm run build", "npx playwright", "git commit", "git push", "gh pr create", "gh pr merge", "gh release create")]
    assert order == sorted(order)
    assert said[-1] == "live: test build 42, https://example.invalid/pull/9"


def test_the_guides_review_comes_before_the_checks_and_stops_a_release_that_leaves_one_wrong(tmp_path):
    rig = Rig(tmp_path)
    ok, said = rig.go(guides=(False, "- `src/planner/GuideView.tsx:9`: wrong"))
    assert not ok and any("GuideView.tsx:9" in line for line in said) and "nothing was pushed" in said[-1]
    assert not rig.did("npm") and not rig.did("git push") and rig.emails == []
    ok, said = rig.go(guides=(False, "- wrong"), checked="it reads an old file")
    assert ok and rig.reviewed == [] and any("it reads an old file" in line for line in said)


def test_the_guides_review_is_not_paid_for_when_practising_or_when_the_app_did_not_change(tmp_path):
    rig = Rig(tmp_path)
    _, said = rig.go(really=False)
    assert rig.reviewed == [] and rig.emails == [] and "would run the guides review" in said
    (tmp_path / "again").mkdir()
    rig = Rig(tmp_path / "again", **{"git diff --name-only origin/integration...HEAD": "spec/a.py\n"})
    assert rig.go()[0] and rig.reviewed == []


def test_ben_is_emailed_once_the_build_is_live(tmp_path):
    rig = Rig(tmp_path)
    _, said = rig.go()
    assert rig.emails == [("Test build 42: Planner: copy a list", ["Copy a list.", "Faster saving."], "https://example.invalid/pull/9")] and "emailed Ben" in said
    (tmp_path / "again").mkdir()
    rig = Rig(tmp_path / "again")
    rig.go(live=lambda build: False)
    assert rig.emails == []


def test_a_practice_run_is_the_default_and_changes_nothing(tmp_path):
    rig = Rig(tmp_path)
    before = (tmp_path / "changelog.json").read_text()
    ok, said = rig.go(really=False)
    assert ok and (tmp_path / "changelog.json").read_text() == before
    assert all(line.startswith(("git branch", "git status", "git fetch", "git merge-base", "git diff", "git rev-list")) for line in rig.ran)
    assert any("test build 42" in line for line in said) and any("would run push" in line for line in said)


@pytest.mark.parametrize("answers, why", [
    ({"git branch --show-current": "main\n"}, "not a branch of its own"),
    ({"git branch --show-current": "\n"}, "not a branch of its own"),
    ({"git status --porcelain": " M src/a.ts\n"}, "not committed"),
    ({"fails": "merge-base"}, "does not hold the latest integration"),
    ({"git diff --name-only origin/integration...HEAD": "src/a.ts\nchangelog.json\n"}, "already changes changelog.json"),
    ({"git diff --name-only origin/integration...HEAD": "\n"}, "nothing to release"),
])
def test_it_stops_before_anything_when_the_branch_is_not_ready(tmp_path, answers, why):
    rig = Rig(tmp_path, **answers)
    ok, said = rig.go()
    assert not ok and why in said[-1]
    assert not rig.did("npm") and not rig.did("git push")


def test_a_failed_check_stops_it_before_the_change_log(tmp_path):
    rig = Rig(tmp_path, fails="vitest")
    ok, said = rig.go()
    assert not ok and any("unit tests failed" in line for line in said)
    assert not rig.did("git commit") and not rig.did("git push")
    assert json.loads((tmp_path / "changelog.json").read_text()) == CHANGELOG


def test_a_refused_change_log_entry_is_put_back(tmp_path):
    rig = Rig(tmp_path, fails="shared-changelog")
    ok, _ = rig.go()
    assert not ok and not rig.did("git push")
    assert json.loads((tmp_path / "changelog.json").read_text()) == CHANGELOG


def test_the_browser_tests_are_skipped_when_no_screen_changed(tmp_path):
    rig = Rig(tmp_path, **{"git diff --name-only origin/integration...HEAD": "spec/a.py\n"})
    ok, said = rig.go()
    assert ok and not rig.did("npx playwright") and any("browser tests skipped" in line for line in said)


def test_the_branch_is_kept_on_github(tmp_path):
    rig = Rig(tmp_path)
    rig.go()
    assert not [line for line in rig.ran if "--delete" in line]


def test_it_says_so_when_the_build_number_moved_or_the_site_never_shows_it(tmp_path):
    ok, said = Rig(tmp_path, **{"git rev-list --count origin/integration": "44\n"}).go()
    assert not ok and "build 44, not 42" in said[-1]
    (tmp_path / "again").mkdir()
    ok, said = Rig(tmp_path / "again").go(live=lambda build: False)
    assert not ok and "not live yet" in said[-1]


def test_it_says_when_the_build_queue_needs_restarting(tmp_path):
    _, said = Rig(tmp_path, **{"git diff --name-only origin/integration...HEAD": "spec/work_queue.py\nspec/runs.jsonl\n"}).go()
    assert any(line.startswith("restart the build queue") for line in said)
    (tmp_path / "again").mkdir()
    _, said = Rig(tmp_path / "again", **{"git diff --name-only origin/integration...HEAD": "src/a.ts\nspec/runs.jsonl\n"}).go()
    assert not any(line.startswith("restart the build queue") for line in said)


def test_it_says_which_training_video_the_release_leaves_out_of_date(tmp_path):
    (tmp_path / "e2e/training-video").mkdir(parents=True)
    for name in ("menu-planner.txt", "menu-planner-meals.txt"):
        (tmp_path / "e2e/training-video" / name).write_text("x")
    _, said = Rig(tmp_path, **{"git diff --name-only origin/integration...HEAD": "src/menu/WeekView.tsx\n"}).go()
    assert [line for line in said if "training video" in line] == ["the menu-planner training video is now out of date: npm run training-video -- menu-planner"]
    _, said = Rig(tmp_path).go()
    assert not any("training video" in line for line in said)


@pytest.mark.parametrize("change, why", [
    ({"steps": {"planner": "minor"}}, "platform"), ({"steps": {"planner": "major", "platform": "patch"}}, "major"),
    ({"steps": {"planer": "minor"}, "changes": [{"app": "planner", "text": "x"}]}, "planer"), ({"title": ""}, "title"),
    ({"changes": [{"app": "planner", "text": "x", "task": "Other"}, {"app": "platform", "text": "y"}]}, "Other"),
])
def test_wrong_notes_are_refused_first(tmp_path, change, why):
    rig = Rig(tmp_path)
    ok, said = rig.go({**NOTES, **change})
    assert not ok and why in said[-1] and rig.ran == []


def test_a_branch_that_only_mends_the_words_of_an_old_change_log_entry_is_released(tmp_path):
    was = json.loads(json.dumps(CHANGELOG))
    was["releases"][0]["changes"] = [{"app": "planner", "text": "The same line twice."}]
    both = {"git diff --name-only origin/integration...HEAD": "src/a.ts\nchangelog.json\n"}
    ok, said = Rig(tmp_path, **both, **{"git show origin/integration:changelog.json": json.dumps(was)}).go(really=False)
    assert ok, said
    was["releases"] = was["releases"][1:]   # the branch holds an entry integration does not
    ok, said = Rig(tmp_path, **both, **{"git show origin/integration:changelog.json": json.dumps(was)}).go(really=False)
    assert not ok and "already changes changelog.json" in said[-1]
