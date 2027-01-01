"""Tests for releasing an approved work order with one script: a faked approved task in a real temporary git
checkout, every command and Planner write faked. Run: python3 -m pytest spec"""

import json, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_branch, work_brief, work_release
from test_release_plan import CHANGELOG, TITLE, approved_task

NOW = "2026-12-23T02:00:00Z"


class Rig:
    def __init__(self, tmp_path, failing=(), changed=("src/planner/copyMerge.ts", "tests/planner-copyMerge.test.ts")):
        self.repo = tmp_path / "apps"
        self.task = approved_task()
        self.checkout = self.repo / ".claude" / "worktrees" / work_branch.branch_for(self.task)
        for name, text in (("src/planner/copyMerge.ts", "export const a = 1\n"), ("spec/runs.jsonl", "")):
            (self.checkout / name).parent.mkdir(parents=True)
            (self.checkout / name).write_text(text)
        work_brief.append_runs(self.checkout, [work_brief.entry(self.checkout, "src/planner/copyMerge.ts", "brief", task=TITLE)])
        (self.checkout / "changelog.json").write_text(json.dumps(CHANGELOG))
        for args in (["init", "-q", "-b", "work"], ["config", "user.name", "Test"],
                     ["config", "user.email", "test@example.invalid"], ["add", "."], ["commit", "-q", "-m", "built"]):
            subprocess.run(["git", "-C", str(self.checkout), *args], check=True, capture_output=True)
        self.ran, self.writes, self.failing, self.changed, self.on_test = [], [], failing, changed, False

    def run(self, argv, cwd):
        self.ran.append((argv, pathlib.Path(cwd)))
        if argv[:3] == ["git", "merge-base", "--is-ancestor"]:
            return (0 if self.on_test else 1), ""
        if argv[:3] == ["git", "rev-list", "--count"]:
            return 0, "2178\n"
        if argv[:2] == ["git", "log"] or argv[:4] == ["git", "diff", "--name-only", "--diff-filter=M"]:
            return 0, ""                                   # no scripts the runner copied in
        if argv[:3] == ["git", "diff", "--name-only"]:
            return 0, "".join(f"{f}\n" for f in self.changed)
        if argv[:3] == ["gh", "pr", "view"]:
            return 0, ("https://github.com/o/r/pull/80\n" if ".url" in argv else "abc123\n")
        name = next((n for n in self.failing if n in " ".join(argv)), None)
        return (1, f"{name} broke") if name else (0, "ok")

    def release(self, **more):
        return self.call(work_release.release, **more)

    def for_review(self, **more):
        return self.call(work_release.for_review, **more)

    def call(self, how, **more):
        return how(self.task, repo=self.repo, planner=pathlib.Path("ben.json"), copy=pathlib.Path("qwen.json"),
                                    run=self.run, write_progress=lambda calls, planner, copy: self.writes.append(calls),
                                    now=lambda: NOW, clock=lambda: "2026-12-23T12:00:00+10:00", **more)

    def commands(self):
        return [" ".join(argv) for argv, _ in self.ran]


def test_a_release_runs_the_checks_commits_the_change_log_publishes_and_ticks_the_task_in_one_write(tmp_path):
    rig = Rig(tmp_path)
    said = rig.release()
    commands = rig.commands()
    checks = (f"{sys.executable} spec/provenance.py", "npx tsc -b", "npx eslint .", f"{sys.executable} scripts/check_secrets.py --all",
              "npm run build", "npx vitest run", f"{sys.executable} -m pytest spec -q", "npx playwright test")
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
    assert "Email Ben: " in said[-1] and said[-1].startswith("released ")


def test_each_way_a_build_goes_out_emails_ben_once(tmp_path, monkeypatch):
    emails = []
    monkeypatch.setattr(work_release.release_email, "send", lambda subject, lines, url: emails.append((subject, url)) or "emailed Ben")
    said = Rig(tmp_path).release()
    assert said[-1].endswith("emailed Ben") and emails == [(f"Test build 2180: {TITLE}", "https://github.com/o/r/pull/80")]
    (tmp_path / "again").mkdir()
    rig = Rig(tmp_path / "again", failing=["npx vitest"])
    rig.release()
    assert len(emails) == 1


def test_a_failing_check_stops_the_release_before_anything_is_written_or_pushed(tmp_path):
    rig = Rig(tmp_path, failing=("eslint",))
    said = rig.release()
    assert not any(c.startswith(("git push", "gh ")) for c in rig.commands()) and rig.writes == []
    assert json.loads((rig.checkout / "changelog.json").read_text()) == CHANGELOG
    assert any("lint failed" in line for line in said)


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


# "Build queue: a work order waiting for review is built where Ben can open it": Ben chose, 2026-12-24, that a work order
# waiting for him is merged into integration, so its build is on the test site while he reviews it.
def waiting_rig(tmp_path):
    rig = Rig(tmp_path)
    rig.task = {**rig.task, "decisions": []}
    return rig


def test_a_work_order_waiting_for_ben_goes_onto_the_test_site_with_its_checks_and_change_log_and_is_not_ticked(tmp_path):
    import work_order
    rig = waiting_rig(tmp_path)
    assert work_order.stage(rig.task) == "waiting for Ben"
    said = rig.for_review()
    commands = rig.commands()
    assert {"npx playwright test", "npx vitest run", f"{sys.executable} -m pytest spec -q"} <= set(commands)
    assert any(c.startswith("gh pr merge") for c in commands) and any(c.startswith("gh release create test-build-2180") for c in commands)
    assert json.loads((rig.checkout / "changelog.json").read_text())["releases"][0]["build"] == 2180
    assert len(rig.writes) == 1 and [c["call"] for c in rig.writes[0]] == ["setWork", "save"]
    work = rig.writes[0][0]["args"][1]
    check = work["checks"][-1]
    assert check["name"] == work_release.ON_TEST and check["passed"] and "test build 2180" in check["output"]
    assert work_order.stage({**rig.task, "work": work}) == "waiting for Ben"     # still Ben's to approve
    assert "for your review" in rig.writes[0][1]["args"][1]["notes"] and said[-1].startswith("on the test site")


def test_a_work_order_already_on_the_test_site_is_not_put_there_again(tmp_path):
    rig = waiting_rig(tmp_path)
    rig.on_test = True
    shown = {"name": work_release.ON_TEST, "passed": True, "at": NOW, "output": "test build 2179: x"}
    rig.task["work"] = {**rig.task["work"], "checks": [shown]}
    said = rig.for_review()
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands()) and rig.writes == []
    assert said == [f"{rig.task['title']}: already on the test site"]


def test_a_build_already_in_integration_without_its_check_gets_the_check_or_planner_would_never_show_it(tmp_path):
    """Merged by hand, or a fix that changed no file: Planner lists a build only with a check later than its build."""
    rig = waiting_rig(tmp_path)
    rig.on_test = True
    said = rig.for_review()
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands())
    check = rig.writes[0][0]["args"][1]["checks"][-1]
    assert (check["name"], check["passed"], check["at"]) == (work_release.ON_TEST, True, NOW)
    assert said == [f"{rig.task['title']}: already on the test site"]


def test_a_work_order_not_waiting_for_ben_is_not_put_on_the_test_site(tmp_path):
    rig = Rig(tmp_path)                                    # approved: the usual release takes it
    assert rig.for_review() == [f"{rig.task['title']}: not waiting for Ben, so not put on the test site"] and rig.writes == []


def test_once_approved_a_work_order_already_on_the_test_site_is_ticked_without_a_second_build(tmp_path):
    rig = Rig(tmp_path)
    on_test = {"name": work_release.ON_TEST, "passed": True, "at": NOW, "output": "test build 2179: https://github.com/o/r/pull/79"}
    rig.task = {**rig.task, "work": {**rig.task["work"], "checks": [on_test]}}
    rig.on_test = True
    said = rig.release()
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands())
    assert [c["call"] for c in rig.writes[0]] == ["setWork", "save", "completeTasks"]
    released = rig.writes[0][0]["args"][1]["checks"][-1]
    assert released["name"] == "released" and "test build 2179" in released["output"]
    assert said[-1].startswith("released") and "test build 2179" in said[-1]


def test_review_waiting_puts_each_waiting_work_order_on_the_test_site(tmp_path, monkeypatch):
    rig = waiting_rig(tmp_path)
    seen = []
    monkeypatch.setattr(work_release, "read_planner", lambda planner, copies: ([rig.task, {"id": "x", "title": "No work"}], {}))
    monkeypatch.setattr(work_release, "for_review", lambda task, **k: seen.append(task["title"]) or ["on the test site"])
    assert work_release.review_waiting(pathlib.Path("ben.json"), pathlib.Path("qwen.json"), rig.repo) == ["on the test site"]
    assert seen == [rig.task["title"]]


def test_a_work_branch_takes_in_integration_before_its_checks_so_the_change_log_and_build_number_are_current(tmp_path):
    rig = waiting_rig(tmp_path)
    rig.for_review()
    commands = rig.commands()
    merge = commands.index("git merge --no-edit origin/integration")
    assert merge < commands.index("npx tsc -b") and merge < commands.index(f"{sys.executable} spec/provenance.py")


def test_a_work_branch_that_conflicts_with_integration_is_not_put_on_the_test_site(tmp_path):
    rig = waiting_rig(tmp_path)
    rig.failing = ("merge --no-edit origin/integration",)
    said = rig.for_review()
    assert "git merge --abort" in rig.commands() and not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands())
    assert rig.writes == [] and "conflicts with integration" in said[-1]


def test_a_conflict_only_in_scripts_the_runner_copied_in_takes_integrations_version_and_goes_on(tmp_path):
    """The runner copies its own spec/ scripts into a long-lived work branch (work_branch.current_scripts); integration's
    newer copy of those is not the task's work, so it wins. Any other conflict still stops."""
    rig = waiting_rig(tmp_path)
    rig.failing = ("merge --no-edit origin/integration",)
    real = rig.run
    def run(argv, cwd):
        if argv[:4] == ["git", "diff", "--name-only", "--diff-filter=U"]:
            rig.ran.append((argv, pathlib.Path(cwd)))
            return 0, "spec/work_take.py\nspec/conftest.py\n"
        if argv[:2] == ["git", "log"] and "--grep=the runner's current spec/ scripts" in argv:
            rig.ran.append((argv, pathlib.Path(cwd)))
            return 0, "spec/work_take.py\nspec/conftest.py\nspec/other.py\n"
        return real(argv, cwd)
    rig.run = run
    said = rig.for_review()
    commands = rig.commands()
    assert "git checkout --theirs -- spec/work_take.py spec/conftest.py" in commands and "git merge --abort" not in commands
    assert any(c.startswith("gh pr merge") for c in commands) and said[-1].startswith("on the test site")
    assert any("took integration's copy of spec/work_take.py, spec/conftest.py" in line for line in said)


def test_after_taking_in_integration_every_script_the_runner_copied_in_is_integrations_version_conflict_or_not(tmp_path):
    """2026-12-24: the Exercise branch kept an old copy of spec/work_brief.py the runner had copied in, with no conflict,
    and its runner tests failed on it. Integration's copy wins for every such script, not only the ones that conflict."""
    rig = waiting_rig(tmp_path)
    real = rig.run
    def run(argv, cwd):
        if argv[:2] == ["git", "log"] and f"--grep={work_release.COPIED}" in argv:
            rig.ran.append((argv, pathlib.Path(cwd)))
            return 0, "spec/work_brief.py\nspec/work_take.py\n"
        if argv[:4] == ["git", "diff", "--name-only", "--diff-filter=M"]:
            rig.ran.append((argv, pathlib.Path(cwd)))
            return 0, "spec/work_brief.py\n"
        return real(argv, cwd)
    rig.run = run
    said = rig.for_review()
    commands = rig.commands()
    restore = commands.index("git checkout origin/integration -- spec/work_brief.py")
    assert commands.index("git merge --no-edit origin/integration") < restore < commands.index(f"{sys.executable} spec/provenance.py")
    assert any("took integration's copy of spec/work_brief.py" in line for line in said)


def test_a_branch_whose_copied_scripts_already_match_integration_changes_nothing_more(tmp_path):
    rig = waiting_rig(tmp_path)
    rig.for_review()
    assert not any(c.startswith("git checkout origin/integration") for c in rig.commands())


def test_a_work_order_already_on_the_test_site_is_not_put_up_again_when_only_the_runners_copied_scripts_differ(tmp_path):
    """2026-12-24: each pass the runner copied its scripts into the Exercise branch as a new commit, so the branch was
    never on integration and went up again as test builds 2326 and 2331. Once on the test site, a branch that differs
    from integration only in spec/ Python is not put up again. The diff runs from where the branch left integration
    (three dots): a plain diff also counts integration's own newer work, such as its change log, and put the Exercise
    build up again as test build 2339."""
    rig = waiting_rig(tmp_path)
    shown = {"name": work_release.ON_TEST, "passed": True, "at": NOW, "output": "test build 2326: https://github.com/o/r/pull/94"}
    rig.task = {**rig.task, "work": {**rig.task["work"], "checks": [shown]}}
    real = rig.run
    def run(argv, cwd):
        if argv[:4] == ["git", "diff", "--name-only", "origin/integration...HEAD"]:
            rig.ran.append((argv, pathlib.Path(cwd)))
            return 0, ""                                   # nothing but copied scripts differs
        return real(argv, cwd)
    rig.run = run
    assert rig.for_review() == [f"{rig.task['title']}: already on the test site"]
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands()) and rig.writes == []


def test_a_work_order_on_the_test_site_with_new_work_of_its_own_goes_up_again(tmp_path):
    rig = waiting_rig(tmp_path)
    shown = {"name": work_release.ON_TEST, "passed": True, "at": NOW, "output": "test build 2326: x"}
    rig.task = {**rig.task, "work": {**rig.task["work"], "checks": [shown]}}
    rig.for_review()
    assert any(c.startswith("gh pr merge") for c in rig.commands())


# "Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"
def review_pass(rig, monkeypatch, **more):
    monkeypatch.setattr(work_release, "read_planner", lambda planner, copies: ([rig.task], {}))
    return work_release.review_waiting(pathlib.Path("ben.json"), pathlib.Path("qwen.json"), rig.repo, run=rig.run,
                                       write_progress=lambda calls, planner, copy: rig.writes.append(calls),
                                       now=lambda: NOW, clock=lambda: "2026-12-23T12:00:00+10:00", **more)


def test_a_build_approved_before_it_was_on_the_test_site_is_still_released(tmp_path, monkeypatch):
    rig = Rig(tmp_path)
    said = review_pass(rig, monkeypatch)
    assert any(c.startswith("gh pr merge") for c in rig.commands()) and said[-1].startswith("released")
    assert [c["call"] for c in rig.writes[0]] == ["setWork", "save", "completeTasks"]


def test_a_build_approved_on_the_test_site_is_ticked_by_the_runners_pass(tmp_path, monkeypatch):
    rig = Rig(tmp_path)
    rig.task["work"]["checks"] = [{"name": work_release.ON_TEST, "passed": True, "at": NOW, "output": "test build 2179: x"}]
    rig.on_test = True
    review_pass(rig, monkeypatch)
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands())
    assert [c["call"] for c in rig.writes[0]] == ["setWork", "save", "completeTasks"]


def test_an_approved_build_already_merged_without_its_check_is_ticked_not_built_again(tmp_path, monkeypatch):
    rig = Rig(tmp_path)
    rig.on_test = True
    review_pass(rig, monkeypatch)
    assert not any(c.startswith(("git push", "gh ", "npx")) for c in rig.commands())
    assert [c["call"] for c in rig.writes[0]] == ["setWork", "save", "completeTasks"]


def test_a_build_that_cannot_go_up_says_why_in_its_work_order_once(tmp_path, monkeypatch):
    rig = waiting_rig(tmp_path)
    rig.failing = ("playwright",)
    review_pass(rig, monkeypatch)
    check = rig.writes[0][0]["args"][1]["checks"][-1]
    assert (check["name"], check["passed"], check["output"]) == (work_release.ON_TEST, False, "browser tests failed")
    rig.task = {**rig.task, "work": rig.writes[0][0]["args"][1]}
    review_pass(rig, monkeypatch)
    assert len(rig.writes) == 1                                   # the same reason is not written again each pass
    rig.failing = ("eslint",)
    review_pass(rig, monkeypatch)
    stuck = [c["output"] for c in rig.writes[1][0]["args"][1]["checks"] if c["name"] == work_release.ON_TEST]
    assert stuck == ["lint failed"]                               # the new reason takes the old one's place
    rig.task = {**rig.task, "work": rig.writes[1][0]["args"][1]}
    rig.failing = ()
    review_pass(rig, monkeypatch)
    assert [c["passed"] for c in rig.writes[2][0]["args"][1]["checks"] if c["name"] == work_release.ON_TEST] == [True]


def test_a_dry_run_that_stops_writes_nothing(tmp_path, monkeypatch):
    rig = waiting_rig(tmp_path)
    rig.failing = ("fetch",)
    review_pass(rig, monkeypatch, dry_run=True)
    assert rig.writes == []


def test_a_pull_request_left_open_by_a_failed_merge_is_used_again(tmp_path):
    """2026-12-24: GitHub answered one merge with 502, and every later try stopped at "a pull request already exists"."""
    rig = waiting_rig(tmp_path)
    real = rig.run
    rig.run = lambda argv, cwd: (0, "OPEN\n") if argv[:3] == ["gh", "pr", "view"] and ".state" in argv else real(argv, cwd)
    said = rig.for_review()
    assert not any(c.startswith("gh pr create") for c in rig.commands()) and any(c.startswith("gh pr merge") for c in rig.commands())
    assert said[-1].startswith("on the test site")


def git(cwd, *args):
    return subprocess.run(["git", "-C", str(cwd), *args], check=True, capture_output=True, text=True).stdout


def test_a_branch_carrying_change_log_entries_of_failed_tries_takes_integrations_change_log(tmp_path):
    """In real git: the entries conflict with integration's newer one, or merge cleanly beside it; either way they go."""
    for conflict in (True, False):
        base, work = tmp_path / f"origin{conflict}", tmp_path / f"work{conflict}"
        base.mkdir()
        git(base, "init", "-q", "-b", "integration")
        for d in (base,):
            git(d, "config", "user.name", "Test"); git(d, "config", "user.email", "test@example.invalid")
        (base / "changelog.json").write_text("old\n")
        git(base, "add", "."); git(base, "commit", "-q", "-m", "start")
        git(tmp_path, "clone", "-q", str(base), str(work))
        git(work, "config", "user.name", "Test"); git(work, "config", "user.email", "test@example.invalid")
        git(work, "checkout", "-q", "-b", "task")
        (work / "changelog.json").write_text("failed try\nold\n")
        (work / "task.txt").write_text("the task's work\n")
        git(work, "add", "."); git(work, "commit", "-q", "-m", "task")
        if conflict:
            (base / "changelog.json").write_text("newer release\nold\n")
            git(base, "commit", "-qam", "release")
        git(work, "fetch", "-q", "origin", "integration")
        said = []
        assert work_release.take_in_integration(work, work_release.run_command, said, work_release.stepper(said, work_release.run_command, False, work))
        assert (work / "changelog.json").read_text() == git(base, "show", "HEAD:changelog.json"), conflict
        assert (work / "task.txt").exists() and git(work, "status", "--short") == ""
