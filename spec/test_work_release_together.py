"""Tests for releasing several approved work orders as one test build: their branches merged into one release
branch, one run of the checks, one change log entry naming them all, one pull request and one Planner write.
Every command is faked except git, which runs in temporary repositories. Run: python3 -m pytest spec"""

import json, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_branch, work_queue, work_release
from test_release_plan import CHANGELOG, approved_task

NOW = "2026-12-24T02:00:00Z"
TASKS = (("Planner: show the copy-merged line in Settings", "planner-copyMerge", "src/planner/copyMerge.ts"),
         ("Build queue: back up the copies", "planner-SettingsView", "src/planner/SettingsView.tsx"))


def git(folder, *args):
    return subprocess.run(["git", "-C", str(folder), *args], check=True, capture_output=True, text=True).stdout


class Rig:
    def __init__(self, tmp_path):
        self.repo = tmp_path / "apps"
        (self.repo / "spec/cards").mkdir(parents=True)
        (self.repo / "changelog.json").write_text(json.dumps(CHANGELOG))
        git(tmp_path, "init", "-q", "-b", "integration", str(self.repo))
        for args in (["config", "user.name", "Test"], ["config", "user.email", "test@example.invalid"],
                     ["add", "."], ["commit", "-q", "-m", "start"]):
            git(self.repo, *args)
        git(self.repo, "update-ref", "refs/remotes/origin/integration", "HEAD")
        self.tasks = []
        for title, card, file in TASKS:
            task = approved_task(title, specCards=card)
            checkout = self.repo / ".claude" / "worktrees" / work_branch.branch_for(task)
            git(self.repo, "worktree", "add", "-q", "-b", work_branch.branch_for(task), str(checkout), "integration")
            (checkout / "spec/cards").mkdir(parents=True, exist_ok=True)
            (checkout / "spec/cards" / f"{card}.md").write_text(f"# {card}\n\n**File:** `{file}`\n**Tests:** `tests/x.test.ts`\n")
            (checkout / file).parent.mkdir(parents=True, exist_ok=True)
            (checkout / file).write_text(f"export const built = '{card}'\n")
            git(checkout, "add", ".")
            git(checkout, "commit", "-q", "-m", f"built {card}")
            work_queue.record_built(checkout, f"{card}.md")
            self.tasks.append(task)
        self.ran, self.writes = [], []

    def run(self, argv, cwd):
        self.ran.append((argv, pathlib.Path(cwd)))
        if argv[:2] in (["git", "push"], ["git", "fetch"]) or "--detach" in argv or argv[:3] == ["git", "worktree", "remove"]:
            return 0, "ok"   # the remote and the edit tool's clean checkout
        if argv[0] == "git":
            done = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
            return done.returncode, done.stdout + done.stderr
        if argv[:3] == ["gh", "pr", "view"]:
            return 0, ("https://github.com/o/r/pull/90\n" if ".url" in argv else "def456\n")
        return 0, "ok"

    def release(self, **more):
        return work_release.release_together(self.tasks, repo=self.repo, planner=pathlib.Path("ben.json"),
                                             copy=pathlib.Path("qwen.json"), run=self.run,
                                             write_progress=lambda calls, planner, copy: self.writes.append(calls),
                                             now=lambda: NOW, clock=lambda: "2026-12-24T12:00:00+10:00", setup=lambda path: None, **more)

    def commands(self):
        return [" ".join(argv) for argv, _ in self.ran]


def test_two_approved_branches_are_released_as_one_test_build_after_one_run_of_the_checks(tmp_path):
    rig = Rig(tmp_path)
    said = rig.release()
    commands = rig.commands()
    for check in (f"{sys.executable} spec/provenance.py", "npx tsc -b", "npx eslint .", "npm run build", "npx vitest run",
                  f"{sys.executable} -m pytest spec -q", "npx playwright test"):
        assert commands.count(check) == 1, check
    release = rig.repo / ".claude" / "worktrees" / "release-together-2-tasks"
    assert {cwd for argv, cwd in rig.ran if argv[:2] == ["npx", "tsc"]} == {release}
    for task in rig.tasks:
        assert f"git merge --no-ff --no-edit {work_branch.branch_for(task)}" in commands
    entries = json.loads((release / "changelog.json").read_text())["releases"]
    assert len(entries) == len(CHANGELOG["releases"]) + 1
    assert entries[0]["build"] == 2 + int(git(release, "rev-list", "--count", "origin/integration", "HEAD").strip()) - 1
    assert [c["text"] for c in entries[0]["changes"]] == ["Show the copy-merged line in Settings.", "Back up the copies."]
    message = git(release, "log", "-1", "--format=%B")
    assert all(f"Planner task: {title}" in message for title, _, _ in TASKS)
    assert sum(c.startswith("gh pr create") for c in commands) == 1 and sum(c.startswith("gh pr merge") for c in commands) == 1
    assert len(rig.writes) == 1
    assert [c["call"] for c in rig.writes[0]] == ["setWork", "save", "setWork", "save", "completeTasks"]
    assert any("released 2 tasks together" in line and "pull/90" in line for line in said)


def test_a_task_not_approved_stops_the_set_before_anything_runs(tmp_path):
    rig = Rig(tmp_path)
    rig.tasks[1]["decisions"] = []
    said = rig.release()
    assert not any(c.startswith(("npx", "gh ", "git push", "git merge")) for c in rig.commands()) and rig.writes == []
    assert any("not approved" in line for line in said)


def test_a_merge_conflict_names_the_branch_and_files_and_leaves_nothing_half_merged(tmp_path):
    rig = Rig(tmp_path)
    clash = rig.repo / ".claude" / "worktrees" / work_branch.branch_for(rig.tasks[1])
    (clash / TASKS[0][2]).parent.mkdir(parents=True, exist_ok=True)
    (clash / TASKS[0][2]).write_text("export const built = 'the other side'\n")
    git(clash, "add", ".")
    git(clash, "commit", "-q", "-m", "the other side")
    said = rig.release()
    release = rig.repo / ".claude" / "worktrees" / "release-together-2-tasks"
    assert work_release.failed(said)
    assert f"merge of {work_branch.branch_for(rig.tasks[1])} conflicts in {TASKS[0][2]}" in said[-1]
    assert git(release, "status", "--porcelain") == "" and rig.writes == []
    assert not any(c.startswith(("npx", "gh ")) for c in rig.commands())


def test_a_release_that_did_not_finish_is_a_failure_and_a_finished_one_is_not():
    assert work_release.failed(["fetch passed", "npx tsc -b failed: error"])
    assert work_release.failed(["task X is not approved"])
    assert not work_release.failed(["fetch passed", "released X in test build 9: https://x; ticked in qwen.json."])
    assert not work_release.failed(["would run the checks once, add one change log entry for 2 tasks, publish"])


def test_main_exits_non_zero_when_a_release_together_fails_and_does_not_say_nothing_was_approved(monkeypatch, capsys):
    monkeypatch.setattr(work_release, "read_planner", lambda planner, copies: ([{"title": "A"}, {"title": "B"}], None))
    monkeypatch.setattr(work_release.plan, "approved", lambda tasks: tasks)
    monkeypatch.setattr(work_release, "release_together", lambda *a, **k: ["merge of work-b conflicts in src/x.ts: nothing was released"])
    assert work_release.main(["--planner", "ben.json", "--together"]) == 1
    out = capsys.readouterr().out
    assert "conflicts in src/x.ts" in out and "No approved work order" not in out
