"""Work orders built from a brief: what the builder, tester and reviewer are told, what a build may
change, and how its files are recorded for provenance ("Build queue: Claude writes a short brief, Qwen builds with Qwen
Code, and Claude reads the change"). Git is real, in a temporary folder; no model is asked."""

import json, subprocess

import pytest

import brief_files, ollama_server, provenance, qwen_code, release_plan, work_brief, work_order, work_prompts, work_release, work_runner, work_trust
from agents import contract
from agents.qwen import Qwen
from test_work_runner import TITLE, WALKTHROUGH, FakeAgent, Rig, git_folder, sample

BRIEF = """# Brief: the recipe box counts its recipes

## Why
Ben wants to see how many there are.

## What to build
`src/kitchen.ts` exports `count(recipes)`.

## Done when
- With no recipes it is 0.
- A deleted recipe is not counted.
"""
WITH_TESTS = BRIEF + "\n### File: tests/kitchen.test.ts\n````\nit('counts')\n````\n"


def brief_task(body=BRIEF, **work):
    data = sample()
    task = data["tasks"][0]
    task["work"] = {"roles": {"cards": "claude", "build": "qwen", "test": "gemini", "review": "claude"}, "steps": [], "checks": [],
                    "cost": {}, "documents": [], **work}
    if body:
        task["work"]["documents"] = [{"type": "cards", "round": 1, "body": body, "submittedAt": "2026-12-26T08:00:00Z", "by": "claude"}]
    data["tasks"] = [task]
    return data


def repository(path):
    """A real checkout with one built file and the log that says so."""
    (path / "README.md").write_text("a kitchen")
    git_folder(path)
    (path / "src").mkdir(exist_ok=True)
    (path / "spec").mkdir(exist_ok=True)
    (path / "src/kitchen.ts").write_text("export const a = 1\n\n\n\n\n\nexport const z = 1\n")
    (path / "spec/runs.jsonl").write_text("")
    work_brief.append_runs(path, [work_brief.entry(path, str(f.relative_to(path)), "card") for f in (path / "src").rglob("*.ts")])
    save(path, "start")
    return path


def save(path, what):
    subprocess.run(["git", "-C", str(path), "add", "-A"], check=True)
    subprocess.run(["git", "-C", str(path), "-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-qm", what], check=True)


def unknown(path):
    """The files provenance refuses."""
    latest = provenance.latest_versions((path / "spec/runs.jsonl").read_text().splitlines())
    files = [str(p.relative_to(path)) for p in (path / "src").rglob("*.ts")]
    return provenance.report(files, latest, lambda f: work_brief.file_hash((path / f).read_bytes()))[1]


# The brief itself

def test_a_task_nobody_wrote_a_brief_for_is_built_from_its_title_and_notes():
    old = brief_task("### File: spec/cards/kitchen.md\n````\ncard\n````\n")["tasks"][0]   # its cards are from before briefs
    for task in (brief_task(None)["tasks"][0], old):
        said = work_brief.of({**task, "notes": "Count the drafts."})
        assert said.startswith(f"# Brief: {TITLE}") and "Count the drafts." in said
    assert "What the title says." in work_brief.of({**old, "notes": ""})


def test_the_author_is_asked_for_a_brief():
    assert "Write a brief: at most" in work_prompts.prompt_for("cards", brief_task(None)["tasks"][0], 1)


def test_a_brief_gives_each_test_whole_even_with_code_fences_inside():
    body = BRIEF + "\n### File: e2e/menu-kitchen.spec.tsx\n````\n```ts\nit('counts')\n```\n````\n### File: tests/a.test.ts\n````\nb\n````\n"
    assert brief_files.files_in(body) == [("e2e/menu-kitchen.spec.tsx", "```ts\nit('counts')\n```\n"), ("tests/a.test.ts", "b\n")]


def test_only_tests_are_written_from_a_brief(tmp_path):
    body = WITH_TESTS + "### File: src/kitchen.ts\n````\ncode\n````\n### File: tests/../src/a.ts\n````\ncode\n````\n"
    assert brief_files.write(body, tmp_path) == ["tests/kitchen.test.ts"]
    assert [str(p.relative_to(tmp_path)) for p in tmp_path.rglob("*.ts")] == ["tests/kitchen.test.ts"]

def test_a_brief_sent_back_is_shown_to_its_author_with_bens_comments():
    task = brief_task()["tasks"][0]
    doc = task["work"]["documents"][0]
    task["decisions"] = [{"documentType": "cards", "round": 1, "answer": "send back", "at": "2026-12-26T09:00:00Z",
                          "fingerprint": work_order.fingerprint(doc["body"]), "comments": [{"line": 0, "text": "", "comment": "Count drafts too"}]}]
    said = work_prompts.prompt_for("cards", task, 2)
    assert "Count drafts too" in said and "A deleted recipe is not counted." in said


@pytest.mark.parametrize("body, why", [
    (BRIEF, ""), (WITH_TESTS, ""), (BRIEF + "word " * work_brief.WORDS_ASKED, ""),
    (BRIEF.split("## Done when")[0], "no bullet"),
    (BRIEF + "word " * work_brief.WORD_LIMIT, "at most"),
    ("The change, described in prose.", "does not start with"),
    (BRIEF + "### File: spec/cards/kitchen.md\n````\ncard\n````\n", "may not give"),
    (BRIEF + "### File: src/kitchen.ts\n````\ncode\n````\n", "may not give"),
    (BRIEF + "### File: tests/../src/a.test.ts\n````\ncode\n````\n", "may not give")])
def test_a_brief_must_be_a_page_with_its_cases_and_may_give_only_tests(body, why):
    found = work_brief.check(body)
    assert found["passed"] == (why == "") and why in found["output"]


def test_a_brief_waits_for_approval_when_the_task_changes_saved_data():
    task = brief_task(touchesSavedData=True)["tasks"][0]
    assert work_order.stage(task) == "cards" and work_brief.of(task) == ""
    assert work_brief.of(brief_task()["tasks"][0]) == BRIEF


# The builder's prompt

def test_the_builder_writes_the_tests_unless_the_brief_gives_them():
    own, given = work_brief.build_prompt(BRIEF), work_brief.build_prompt(WITH_TESTS)
    assert "Write the tests too" in own and "A deleted recipe is not counted." in own
    assert "`tests/kitchen.test.ts` are already written" in given and "it('counts')" not in given
    assert "cannot be edited" in given and "plainly wrong" in work_brief.build_prompt(WITH_TESTS, own_tests_only=False)


def test_the_builder_is_told_what_an_earlier_build_got_wrong():
    checks = [{"name": "browser tests", "passed": False, "output": "the menu did not open", "at": "2026-12-26T08:30:00Z"}]
    assert "the menu did not open" in work_prompts.prompt_for("build", brief_task(checks=checks)["tasks"][0], 1, agent="qwen")


# What a build may change, and the record of it

def test_a_stray_file_or_no_change_fails_the_build_and_a_file_the_brief_names_does_not(tmp_path):
    path = repository(tmp_path)
    assert work_brief.files_check(path, BRIEF)[1:] == (False, "no file was changed")
    (path / "src/kitchen.ts").write_text("export const a = 2\n")
    assert work_brief.files_check(path, BRIEF)[1]
    (path / "debug.mjs").write_text("x")
    name, ok, why = work_brief.files_check(path, BRIEF)
    assert not ok and "debug.mjs" in why
    assert work_brief.files_check(path, BRIEF + "\nChange `debug.mjs`.")[1]


def test_the_files_a_brief_build_changed_are_known_to_provenance_and_named_in_the_change_log(tmp_path):
    path = repository(tmp_path)
    (path / "src/kitchen.ts").write_text("export const a = 2\n")
    (path / "src/new box.ts").write_text("export const b = 1\n")
    assert unknown(path) == 2
    assert work_brief.record(path, TITLE, "qwen") == ["src/kitchen.ts", "src/new box.ts"]
    assert unknown(path) == 0
    assert work_brief.files_built(path, TITLE) == ["src/kitchen.ts", "src/new box.ts"] and work_brief.files_built(path, "Another") == []
    (path / "src/kitchen.ts").write_text("export const a = 3\n")
    assert unknown(path) == 1   # changed by hand after its build


def two_builds(path, recorded=True):
    """A work branch and integration each change a different part of the same file, and git merges them."""
    repository(path)
    git = lambda *a: subprocess.run(["git", "-C", str(path), "-c", "user.name=t", "-c", "user.email=t@example.invalid", *a], check=True, capture_output=True)
    git("branch", "theirs")
    for branch, old, new in ((None, "a = 1", "a = 2"), ("theirs", "z = 1", "z = 2")):
        if branch:
            git("checkout", "-qb", "ours")
            git("checkout", "-q", branch)
        (path / "src/kitchen.ts").write_text((path / "src/kitchen.ts").read_text().replace(old, new))
        if recorded or not branch:
            work_brief.append_runs(path, [work_brief.entry(path, "src/kitchen.ts", "brief", task=TITLE)])
        (path / ".gitattributes").write_text("spec/runs.jsonl merge=union\n")
        save(path, new)
    git("checkout", "-q", "ours")
    git("merge", "-q", "--no-edit", "theirs")


def test_two_builds_git_merged_cleanly_are_known_to_provenance(tmp_path):
    two_builds(tmp_path)
    assert unknown(tmp_path) == 1
    said = []
    work_release.keep_merged(tmp_path, TITLE, said)
    assert unknown(tmp_path) == 0 and said == ["kept both builds' work in src/kitchen.ts"]
    assert work_brief.record_merged(tmp_path) == []   # once


def test_a_merge_with_a_change_no_build_made_is_still_refused(tmp_path):
    two_builds(tmp_path, recorded=False)
    assert work_brief.record_merged(tmp_path) == [] and unknown(tmp_path) == 1


# A whole work order through the runner

class BriefRig(Rig):
    """The runner's rig with a real checkout and a builder that changes a file."""

    def __init__(self, tmp_path, leaves="src/kitchen.ts", **more):
        super().__init__(tmp_path, brief_task(None), **more)
        self.leaves = leaves
        (tmp_path / ".gitignore").write_text("planner*.json\nlogs/\n")
        repository(tmp_path)

    def agent(self, name):
        rig, given = self, {"cards": BRIEF, "test": WALKTHROUGH, "review": "Built and checked."}

        class Builder(FakeAgent):
            def run(self, job):
                if job.role in ("build", "fix"):
                    target = rig.folder / rig.leaves
                    target.write_text((target.read_text() if target.exists() else "") + f"// {job.role}\n")
                return super().run(job)
        return Builder(name, self.ran, given, self.failing_roles, self.handing_off)


def test_a_new_task_goes_from_a_brief_to_bens_review(tmp_path):
    rig = BriefRig(tmp_path)
    for _ in range(4):
        rig.run()
    assert [(role, who) for role, who, _ in rig.ran] == [("cards", "claude"), ("build", "qwen"), ("test", "gemini"), ("review", "claude")]
    build = rig.ran[1][2]
    assert build.brief == BRIEF
    assert work_order.stage(rig.task()) == "waiting for Ben"
    assert unknown(tmp_path) == 0 and work_brief.files_built(tmp_path, TITLE) == ["src/kitchen.ts"]


def test_a_stray_file_fails_the_build_before_the_slow_checks_and_nothing_is_recorded(tmp_path):
    rig = BriefRig(tmp_path, leaves="debug.mjs")
    rig.run()
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert (step["role"], step["result"]) == ("build", "failed") and work_brief.OUTSIDE in step["note"]
    assert rig.commands == [] and work_brief.files_built(tmp_path, TITLE) == []


def test_a_failed_test_never_sends_a_brief_back_to_its_author(tmp_path):
    rig = BriefRig(tmp_path, failing_commands=("test",))
    rig.command = lambda cmd, cwd: (1, " FAIL  tests/other.test.ts") if cmd[-1] == "test" else (0, "")
    rig.run()
    rig.run()
    assert work_order.next_step(rig.task()) == "build"


def test_when_qwen_hands_off_claude_builds_the_same_brief(tmp_path):
    rig = BriefRig(tmp_path, handing_off=("build",))
    rig.run()
    rig.run()
    assert work_order.agent_for("build", rig.task()) == "claude"


def test_the_tester_and_the_reviewer_are_given_the_brief_and_the_change_itself(monkeypatch, tmp_path):
    monkeypatch.setattr(work_brief, "change", lambda folder: (["src/kitchen.ts"], "+export const a = 2"))
    task = brief_task()["tasks"][0]
    for role in ("test", "review", "fix"):
        said = work_prompts.prompt_for(role, task, 1, agent="claude", folder=tmp_path)
        assert "+export const a = 2" in said and "A deleted recipe is not counted." in said
    assert "First read the change against the brief" in work_prompts.prompt_for("review", task, 1, folder=tmp_path)
    assert "No screen changed" in work_prompts.prompt_for("test", task, 1, folder=tmp_path)


# Qwen Code

class FakeSession:
    """Stands in for Qwen Code: each try is `(tokens, replies, words, cut off by the time limit)`."""
    asked, tries = [], []

    def __init__(self, folder, given):
        self.folder, self.place, self.given = folder, folder, given
        (folder / "try-1.err").write_text("connection refused")

    def ask(self, prompt, n):
        self.asked.append(prompt)
        return self.tries[n - 1] if n <= len(self.tries) else (10, 1, "done", False)


@pytest.fixture
def qwen(monkeypatch, tmp_path):
    (tmp_path / "cli.js").write_text("")
    monkeypatch.setattr(qwen_code, "cli", lambda: tmp_path / "cli.js")
    monkeypatch.setattr(qwen_code, "Session", FakeSession)
    monkeypatch.setattr(ollama_server, "ensure", lambda: True)
    monkeypatch.setattr(FakeSession, "asked", [])
    monkeypatch.setattr(FakeSession, "tries", [])
    fails = []
    monkeypatch.setattr(qwen_code, "still_fails", lambda session, body: fails.pop(0) if fails else "")
    job = contract.Job(task=TITLE, role="build", prompt="Build it.", brief=BRIEF, folder=tmp_path)
    return fails, lambda: Qwen().run(job)


def test_a_later_try_is_told_what_still_fails_and_passes(qwen):
    fails, run = qwen
    fails.append("TYPES:\nsrc/a.ts(1,1): error")
    result = run()
    assert result.passed and result.cost["qwenTokens"] == 20 and "2 tries" in result.checks[0]["output"]
    assert FakeSession.asked[0] == "Build it." and "src/a.ts(1,1): error" in FakeSession.asked[1]


def test_out_of_tries_the_build_is_handed_off_with_what_still_fails(qwen):
    fails, run = qwen
    fails += ["one", "two", "the last failure"]
    result = run()
    assert not result.passed and result.log["result"] == "handed off" and "the last failure" in result.checks[0]["output"]
    assert len(FakeSession.asked) == qwen_code.TRIES


def test_a_session_cut_off_by_the_time_limit_is_tried_again_even_when_every_check_passes(qwen, monkeypatch):
    """"Build queue: a build Qwen ran out of time on is not passed just because the old tests still pass"."""
    monkeypatch.setattr(FakeSession, "tries", [(10, 5, "half way", True)])
    result = qwen[1]()
    assert result.passed and "2 tries" in result.checks[0]["output"]
    assert "stopped by the time limit" in FakeSession.asked[1] and "each line under Done when" in FakeSession.asked[1]


def test_a_cut_off_session_is_told_what_fails_too(qwen, monkeypatch):
    fails, run = qwen
    monkeypatch.setattr(FakeSession, "tries", [(10, 5, "half way", True)])
    fails.append("TYPES:\nbroken")
    assert run().passed and "stopped by the time limit" in FakeSession.asked[1] and "TYPES:\nbroken" in FakeSession.asked[1]


def test_a_build_whose_every_session_is_cut_off_is_handed_off_and_never_passed(qwen, monkeypatch):
    monkeypatch.setattr(FakeSession, "tries", [(10, 5, "half way", True)] * qwen_code.TRIES)
    result = qwen[1]()
    assert not result.passed and result.log["result"] == "handed off" and "time limit" in result.checks[0]["output"]


@pytest.mark.parametrize("err,cut", [("Run aborted: wall-clock budget of 3000s exceeded (--max-wall-time).", True), ("", False)])
def test_a_session_says_whether_the_time_limit_stopped_it(monkeypatch, tmp_path, err, cut):
    session = object.__new__(qwen_code.Session)
    session.folder = session.place = tmp_path
    monkeypatch.setattr(qwen_code.qwen_model, "model_lock_path", lambda: tmp_path / "lock")
    monkeypatch.setattr(session, "argv", lambda args: ["sh", "-c", f"echo '{err}' >&2"])
    assert session.ask("Build it.", 1) == (0, 0, "", cut)


def test_claude_builds_and_fixes_running_only_the_tests_for_its_change_and_qwen_runs_them_all():
    """"Build queue: Claude runs only the tests for what it changed, and the release runs the full checks"."""
    claude, local = (work_brief.build_prompt(BRIEF, own_tests_only=only) for only in (False, True))
    assert work_brief.ONLY_CHANGED in claude and "all tests, types and lint" not in claude
    assert work_brief.ONLY_CHANGED not in local and "all tests, types and lint pass" in local
    assert work_brief.ONLY_CHANGED in work_prompts.prompt_for("fix", brief_task()["tasks"][0], 1, agent="claude")


def test_after_try_again_the_builder_gets_the_tasks_notes_and_not_before():
    """"Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"."""
    for agent in ("qwen", "claude"):
        task = {**brief_task()["tasks"][0], "notes": "Look in the kitchen file."}
        assert "Look in the kitchen file." not in work_prompts.prompt_for("build", task, 1, agent=agent)
        task["work"]["triedAgainAt"] = "2027-01-01T00:00:00.000Z"
        assert "Look in the kitchen file." in work_prompts.prompt_for("build", task, 1, agent=agent)


def test_every_release_still_runs_the_full_suites():
    ran = dict(release_plan.checks())
    assert ran["unit tests"] == ["npx", "vitest", "run"] and ran["browser tests"] == ["npx", "playwright", "test"]
    assert ran["runner tests"][1:] == ["-m", "pytest", "spec", "-q"]
    trust = dict(work_trust.TRUST_CHECKS)
    assert trust["tests"] == ["npm", "run", "test"] and trust["browser tests"] == ["npm", "run", "e2e"]


def test_a_model_that_is_not_running_is_a_failed_run_and_not_three_tries(qwen, monkeypatch):
    monkeypatch.setattr(FakeSession, "tries", [(0, 0, "", False)])
    result = qwen[1]()
    assert not result.passed and "connection refused" in result.output and len(FakeSession.asked) == 1
    assert result.log.get("result") != "handed off"


def test_ollama_is_started_before_every_try(qwen, monkeypatch):
    fails, run = qwen
    fails.append("one")
    seen = []
    monkeypatch.setattr(ollama_server, "ensure", lambda: seen.append(len(FakeSession.asked)) or True)
    assert run().passed and seen == [0, 1]


def test_ollama_that_does_not_start_is_a_failed_run_that_says_so_and_asks_nothing(qwen, monkeypatch):
    monkeypatch.setattr(ollama_server, "ensure", lambda: False)
    result = qwen[1]()
    assert not result.passed and "Ollama, which runs Qwen, did not start" in result.output and FakeSession.asked == []
    assert result.log.get("result") != "handed off"


def test_without_qwen_code_on_the_mac_the_run_fails_and_says_how_to_set_it_up(monkeypatch, tmp_path):
    monkeypatch.setattr(qwen_code, "cli", lambda: tmp_path / "missing.js")
    result = Qwen().run(contract.Job(task=TITLE, role="build", brief=BRIEF, folder=tmp_path))
    assert not result.passed and "not set up" in result.output


def test_the_limits_lock_the_given_tests_and_git_and_reach_only_the_model(tmp_path):
    said = qwen_code.limits(tmp_path / "app", tmp_path / "place", ["tests/kitchen.test.ts"], tmp_path / ".git")
    allowed, locked = said.index(f'(allow file-write* (subpath "{tmp_path}/app")'), said.index(f'(literal "{tmp_path}/app/tests/kitchen.test.ts")')
    assert allowed < locked < said.index(f'(deny file-write* (subpath "{tmp_path}/.git"))')
    assert said.count("(allow network*") == 2 and 'remote ip "localhost:11434"' in said


def test_a_sessions_log_gives_its_tokens_replies_and_last_words():
    lines = [{"type": "system"}, {"type": "assistant", "message": {"usage": {"input_tokens": 5, "output_tokens": 2}, "content": [{"type": "text", "text": "Reading."}]}},
             {"type": "assistant", "message": {"usage": {"input_tokens": 9, "output_tokens": 1}, "content": [{"type": "tool_use"}]}}]
    assert qwen_code.used("\n".join(map(json.dumps, lines)) + "\nnot json") == (17, 2, "Reading.")
