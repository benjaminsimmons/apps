"""Tests for what a release of an approved work order does, worked out without running anything. Run: python3 -m pytest spec"""

import pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import release_plan as plan
import work_decisions

TITLE = "Planner: show the copy-merged line in Settings"
CHANGELOG = {"about": "x", "releases": [
    {"edition": "test", "build": 2172, "time": "t", "versions": {"planner": "1.34.0"}, "changes": []},
    {"edition": "test", "build": 2100, "time": "t", "versions": {"planner": "1.30.0", "platform": "1.9.2"}, "changes": []},
    {"edition": "main", "build": 248, "time": "t", "versions": {"trip": "1.0.0"}, "changes": []}]}


def approved_task(title=TITLE, **more):
    review = "Built the Settings line."
    work = {"roles": {"build": "qwen"}, "checks": [], "cost": {"claudeTokens": 0, "geminiTokens": 0, "qwenMinutes": 0},
            "steps": [{"role": r, "agent": a, "attempts": 1, "minutes": 1, "result": "passed", "at": "2026-12-23T01:00:00Z"}
                      for r, a in (("build", "qwen"), ("test", "gemini"))],
            "documents": [{"type": "build review", "round": 1, "body": review, "submittedAt": "x", "by": "claude"}]}
    return {"id": "t1", "title": title, "notes": "Old notes.", "updatedAt": "x", "work": work,
            "decisions": [{"documentType": "build review", "round": 1, "answer": "approve", "at": "y",
                           "fingerprint": work_decisions.fingerprint(review)}], **more}


def test_only_approved_live_tasks_are_released():
    waiting = approved_task("Waiting one", decisions=[])
    done = approved_task("Done one", done=True)
    assert [t["title"] for t in plan.approved([approved_task(), waiting, done, {"id": "x", "title": "No work"}])] == [TITLE]


@pytest.mark.parametrize("targets, versions", [
    (["src/planner/SettingsView.tsx", "src/planner/copyMerge.ts"], {"planner": "1.35.0"}),   # a screen: minor
    (["src/planner/copyMerge.ts"], {"planner": "1.34.1"}),                                    # logic only: patch
    (["src/shared/dates.ts"], {"platform": "1.9.3"}),
    (["src/trip/TripView.tsx", "src/planner/a.ts"], {"trip": "1.1.0", "planner": "1.34.1"}),
    (["src/exercise/x.ts"], {"exercise": "1.0.0"}),                                           # a new line starts at 1.0.0
])
def test_each_line_a_release_changes_goes_up_one_step_from_its_last_version(targets, versions):
    assert plan.versions(CHANGELOG, targets) == versions


def test_the_entry_is_a_test_release_with_one_plain_change_line_per_version():
    entry = plan.entry(CHANGELOG, approved_task(), ["src/planner/SettingsView.tsx"], 2180, "2026-12-23T12:00:00+10:00")
    assert entry == {"edition": "test", "build": 2180, "time": "2026-12-23T12:00:00+10:00", "versions": {"planner": "1.35.0"},
                     "changes": [{"app": "planner", "text": "Show the copy-merged line in Settings."}]}


def test_the_build_number_counts_the_change_log_commit_and_the_merge_commit():
    assert plan.build_number(2178) == 2180


def test_the_checks_are_every_check_a_release_needs_and_the_browser_tests_can_be_left_out():
    names = [name for name, _ in plan.checks()]
    assert names == ["provenance", "typecheck", "lint", "secrets", "build", "unit tests", "runner tests", "browser tests"]
    assert "browser tests" not in [name for name, _ in plan.checks(browser=False)]
    assert dict(plan.checks())["secrets"] == [sys.executable, "scripts/check_secrets.py", "--all"]


def test_the_python_checks_run_on_the_runners_own_python_not_whatever_python3_is_first_on_the_path():
    """2026-12-24: the runner's service found a python3 without pytest, so 'runner tests' failed there and nowhere else."""
    python = [argv for _, argv in plan.checks() if "spec/provenance.py" in argv or "pytest" in argv or "scripts/check_secrets.py" in argv]
    assert len(python) == 3 and {argv[0] for argv in python} == {sys.executable}


def test_the_publish_steps_push_the_branch_open_a_pull_request_into_integration_merge_it_and_attach_the_edit_tool():
    steps = plan.publish("work-planner-show-the-copy-merged-line-in-settings", TITLE, 2180, ["Show the line."])
    names = [name for name, _ in steps]
    assert names == ["push", "pull request", "merge", "delete the branch on GitHub"]
    push, pr, merge, delete = (argv for _, argv in steps)
    assert push == ["git", "push", "-u", "origin", "work-planner-show-the-copy-merged-line-in-settings"]
    assert pr[:6] == ["gh", "pr", "create", "--base", "integration", "--head"] and TITLE in pr
    assert merge == ["gh", "pr", "merge", "work-planner-show-the-copy-merged-line-in-settings", "--merge"]
    assert delete == ["git", "push", "origin", "--delete", "work-planner-show-the-copy-merged-line-in-settings"]
    release = plan.edit_tool_release(2180, "abc123", ["Show the line."])
    assert release[:3] == ["gh", "release", "create"] and "test-build-2180" in release and "--prerelease" in release
    assert release[release.index("--target") + 1] == "abc123"


def test_the_ticks_are_one_write_marking_the_task_released_noted_and_done():
    entry = plan.entry(CHANGELOG, approved_task(), ["src/planner/SettingsView.tsx"], 2180, "2026-12-23T12:00:00+10:00")
    calls = plan.ticks([approved_task()], entry, "https://github.com/o/r/pull/80", "2026-12-23T02:00:00Z")
    assert [c["call"] for c in calls] == ["setWork", "save", "completeTasks"]
    work = calls[0]["args"][1]
    assert work["checks"][-1] == {"name": "released", "passed": True, "at": "2026-12-23T02:00:00Z",
                                  "output": "test build 2180, Planner 1.35.0: https://github.com/o/r/pull/80"}
    assert calls[1]["args"] == [{"task": TITLE}, {"notes": "2026-12-23: released in test build 2180 (Planner 1.35.0, "
                                                           "https://github.com/o/r/pull/80).\n\nOld notes."}]
    assert calls[2]["args"] == [[{"task": TITLE}]]


def test_the_cards_a_work_order_built_count_as_queued_only_when_built_from_their_current_text(tmp_path):
    state = {"a.md": {"result": "passed"}, "b.md": {"result": "failed"}}
    assert plan.unbuilt(["a.md", "b.md", "c.md"], state, lambda name, entry: entry.get("result") == "passed") == ["b.md", "c.md"]


def test_the_screens_change_when_a_release_touches_src_e2e_public_or_the_site_build():
    assert not plan.changes_screens(["spec/work_runner.py", "spec/cards/planner-stage.md", "changelog.json"])
    assert not plan.changes_screens([])
    for path in ("src/planner/stage.ts", "e2e/planner-grid.spec.ts", "public/claude/SKILL.md", "index.html",
                 "vite.config.ts", "playwright.config.ts", "package.json", "package-lock.json"):
        assert plan.changes_screens(["spec/x.py", path]), path


def test_one_entry_for_several_tasks_names_each_task():
    one, two = approved_task(), approved_task("Build queue: back up the copies")
    entry = plan.entry_for(CHANGELOG, [(one, ["src/planner/SettingsView.tsx"]), (two, ["spec/work_files.py", "src/App.tsx"])],
                           2190, "2026-12-24T12:00:00+10:00")
    assert entry["versions"] == {"planner": "1.35.0", "platform": "1.10.0"}
    assert entry["changes"] == [{"app": "planner", "text": "Show the copy-merged line in Settings."},
                                {"app": "platform", "text": "Back up the copies."}]


@pytest.mark.parametrize("title, targets, app", [
    ("Planner: add images", ["src/shared/image.ts", "src/shared/shrink.ts", "src/planner/AddImage.tsx"], "planner"),
    ("Menu planner: add a box", ["src/planner/a.ts", "src/menu/b.ts"], "menu"),
    ("App Builder: a count", ["src/planner/a.ts", "src/planner/b.ts", "src/builder/c.tsx"], "builder"),
    ("Add images", ["src/planner/a.ts", "src/trip/b.ts", "src/trip/c.ts"], "trip"),
    ("Planner: faster dates", ["src/shared/dates.ts"], "platform"),
])
def test_each_change_shows_once_under_the_app_it_is_for_and_every_version_goes_up(title, targets, app):
    """"Build queue: What changed says each change once, and says what a fix changed"."""
    entry = plan.entry_for(CHANGELOG, [(approved_task(title), targets)], 2190, "2026-12-24T12:00:00+10:00")
    assert [c["app"] for c in entry["changes"]] == [app]
    assert set(entry["versions"]) == {plan.line_of(t) for t in targets}


def test_a_fix_says_what_it_changed_once_the_build_before_it_was_on_the_test_site():
    task = approved_task("Planner: add images")
    again = "## What you asked for\n- Done: a Remove button.\n## What changed\nEach image has a Remove button.\n## Summary\nImages."
    task["work"]["documents"].append({"type": "build review", "round": 2, "body": again, "submittedAt": "z", "by": "claude"})
    assert plan.change_text(task) == "Add images."   # nobody has seen the first round, so the title says it all
    task["work"]["checks"] = [{"name": plan.ON_TEST, "passed": True, "at": "y", "output": "test build 1"}]
    assert plan.change_text(task) == "Each image has a Remove button."
