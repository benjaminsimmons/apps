"""Tests for releasing an approved work order with one script: a faked approved task in a real temporary git
checkout, every command and Planner write faked. Run: python3 -m pytest spec"""

import json, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_branch, work_queue, work_release
from test_release_plan import CHANGELOG, TITLE, approved_task

CARD = "# planner-copyMerge\n\n**File:** `src/planner/copyMerge.ts`\n**Tests:** `tests/planner-copyMerge.test.ts`\n"
NOW = "2026-12-23T02:00:00Z"


class Rig:
    def __init__(self, tmp_path, failing=(), changed=("src/planner/copyMerge.ts", "spec/cards/planner-copyMerge.md")):
        self.repo = tmp_path / "apps"
        self.task = approved_task(specCards="planner-copyMerge")
        self.checkout = self.repo / ".claude" / "worktrees" / work_branch.branch_for(self.task)
        (self.checkout / "spec/cards").mkdir(parents=True)
        (self.checkout / "spec/cards/planner-copyMerge.md").write_text(CARD)
        (self.checkout / "changelog.json").write_text(json.dumps(CHANGELOG))
        for args in (["init", "-q", "-b", "work"], ["config", "user.name", "Test"],
                     ["config", "user.email", "test@example.invalid"], ["add", "."], ["commit", "-q", "-m", "built"]):
            subprocess.run(["git", "-C", str(self.checkout), *args], check=True, capture_output=True)
        work_queue.record_built(self.checkout, "planner-copyMerge.md")
        self.ran, self.writes, self.failing, self.changed = [], [], failing, changed

    def run(self, argv, cwd):
        self.ran.append((argv, pathlib.Path(cwd)))
        if argv[:3] == ["git", "rev-list", "--count"]:
            return 0, "2178\n"
        if argv[:3] == ["git", "diff", "--name-only"]:
            return 0, "".join(f"{f}\n" for f in self.changed)
        if argv[:3] == ["gh", "pr", "view"]:
            return 0, ("https://github.com/o/r/pull/80\n" if ".url" in argv else "abc123\n")
        name = next((n for n in self.failing if n in " ".join(argv)), None)
        return (1, f"{name} broke") if name else (0, "ok")

    def release(self, **more):
        return work_release.release(self.task, repo=self.repo, planner=pathlib.Path("ben.json"), copy=pathlib.Path("qwen.json"),
                                    run=self.run, write_progress=lambda calls, planner, copy: self.writes.append(calls),
                                    now=lambda: NOW, clock=lambda: "2026-12-23T12:00:00+10:00", **more)

    def commands(self):
        return [" ".join(argv) for argv, _ in self.ran]


def test_a_release_runs_the_checks_commits_the_change_log_publishes_and_ticks_the_task_in_one_write(tmp_path):
    rig = Rig(tmp_path)
    said = rig.release()
    commands = rig.commands()
    checks = ("python3 spec/provenance.py", "npx tsc -b", "npx eslint .", "python3 scripts/check_secrets.py --all",
              "npm run build", "npx vitest run", "python3 -m pytest spec -q", "npx playwright test")
    assert set(checks) <= set(commands)
    assert {cwd for argv, cwd in rig.ran if " ".join(argv) in checks} == {rig.checkout}
    clean = {cwd for argv, cwd in rig.ran if argv[:3] in (["npm", "ci", "--no-audit"], ["npm", "run", "edit-tool"], ["gh", "release", "create"])}
    assert clean == {rig.repo / ".claude/worktrees/release-test-build-2180"}
    order = [next(i for i, c in enumerate(commands) if c.startswith(p)) for p in
             ("npx playwright test", "npx vitest run tests/shared-changelog.test.ts", "git push -u origin",
              "gh pr create --base integration", "gh pr merge", "git push origin --delete", "npm run edit-tool",
              "gh release create test-build-2180")]
    assert order == sorted(order)
    log = json.loads((rig.checkout / "changelog.json").read_text())["releases"][0]
    assert log["build"] == 2180 and log["versions"] == {"planner": "1.34.1"}
    message = subprocess.run(["git", "-C", str(rig.checkout), "log", "-1", "--format=%B"], capture_output=True, text=True).stdout
    assert "change log, test build 2180" in message and f"Planner task: {TITLE}" in message
    assert len(rig.writes) == 1 and [c["call"] for c in rig.writes[0]] == ["setWork", "save", "completeTasks"]
    assert any("https://github.com/o/r/pull/80" in line for line in said)


def test_a_failing_check_stops_the_release_before_anything_is_written_or_pushed(tmp_path):
    rig = Rig(tmp_path, failing=("eslint",))
    said = rig.release()
    assert not any(c.startswith(("git push", "gh ")) for c in rig.commands()) and rig.writes == []
    assert json.loads((rig.checkout / "changelog.json").read_text()) == CHANGELOG
    assert any("lint failed" in line for line in said)


def test_a_card_the_queue_would_build_again_stops_the_release(tmp_path):
    rig = Rig(tmp_path)
    (rig.checkout / "spec/cards/planner-copyMerge.md").write_text(CARD + "\nA new rule.\n")
    said = rig.release()
    assert rig.ran == [] and any("planner-copyMerge.md" in line and "not built" in line for line in said)


def test_a_dry_run_says_every_step_and_runs_only_the_reads(tmp_path):
    rig = Rig(tmp_path)
    said = rig.release(dry_run=True)
    assert [c for c in rig.commands()] == ["git diff --name-only origin/integration...HEAD", "git rev-list --count origin/integration HEAD"]
    assert rig.writes == [] and json.loads((rig.checkout / "changelog.json").read_text()) == CHANGELOG
    text = "\n".join(said)
    for step in ("would run provenance", "would run browser tests", "would add the change log entry: test build 2180",
                 "would run push", "would run merge", "would attach the edit tool", "would write 3 Planner calls"):
        assert step in text


def test_the_browser_tests_can_be_left_out(tmp_path):
    rig = Rig(tmp_path)
    rig.release(browser=False)
    assert "npx playwright test" not in rig.commands()


def test_a_task_that_is_not_approved_is_not_released(tmp_path):
    rig = Rig(tmp_path)
    rig.task["decisions"] = []
    said = rig.release()
    assert rig.ran == [] and any("not approved" in line for line in said)


def test_a_release_that_changes_only_spec_files_skips_the_browser_tests_and_says_so(tmp_path):
    rig = Rig(tmp_path, changed=("spec/work_runner.py", "spec/test_work_runner.py"))
    said = rig.release()
    assert "npx playwright test" not in rig.commands()
    assert "browser tests skipped: no file the screens use changed (only spec/work_runner.py, spec/test_work_runner.py)" in said
    assert any("pull/80" in line for line in said)


def test_a_release_that_changes_src_e2e_or_public_runs_the_browser_tests(tmp_path):
    for changed in ("src/planner/copyMerge.ts", "e2e/planner-grid.spec.ts", "public/schemas/planner.schema.json"):
        rig = Rig(tmp_path / changed.split("/")[0], changed=("spec/work_runner.py", changed))
        rig.release()
        assert "npx playwright test" in rig.commands(), changed


def test_the_change_log_is_written_with_two_space_indents_and_only_the_new_entry_added(tmp_path):
    """"Build queue: the release tool writes changelog.json with one-space indents": the file's own two-space
    layout is kept, so the release's diff is the new entry and nothing else."""
    rig = Rig(tmp_path)
    before = json.dumps(CHANGELOG, indent=2, ensure_ascii=False) + "\n"
    (rig.checkout / "changelog.json").write_text(before)
    rig.release()
    after = (rig.checkout / "changelog.json").read_text()
    entry = json.loads(after)["releases"][0]
    assert after == json.dumps({**CHANGELOG, "releases": [entry, *CHANGELOG["releases"]]}, indent=2, ensure_ascii=False) + "\n"
    old = before.splitlines()
    assert all(line in after.splitlines() for line in old)   # every line that was there is still there, unchanged
