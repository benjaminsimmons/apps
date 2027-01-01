"""Tests for the Mac runner: it merges Ben's file and the copies, runs each task's next step with the agent the
settings name, checks the build, and writes progress to its own copy. Every agent, command and write is faked:
no model is asked, no npm runs and scripts/planner_edit.ts is never run. Run: python3 -m pytest spec"""

import copy, json, pathlib, re, subprocess, sys, time

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import review_text, work_branch, work_decisions, work_merge, work_order, work_prompts, work_runner, work_step, work_take
import browser_port
from agents import claude_limits, contract

PROVENANCE = dict(work_runner.TRUST_CHECKS)["provenance"]   # the runner's own provenance script, run against the checkout

FIXTURE = pathlib.Path(__file__).resolve().parent / "fixtures" / "planner-sample.json"
PACKAGE = pathlib.Path(__file__).resolve().parent.parent / "package.json"
TITLE = "Add a recipe box"
CARD_TEXT = "# kitchen-RecipeBox\nThe recipe box holds saved recipes."
CHECKED = "\nCards checked: kitchen-RecipeBox"
WALKTHROUGH = "## What to open\nThe menu page.\n## What to do\nPress Add recipe.\n## What you should see\nA recipe box." + CHECKED
AGAIN = "## What you asked for\n- Done: the box is blue.\n## What changed\nThe recipe box is blue.\n## Summary\nIt works."
CARDS_DOC = f"### File: spec/cards/kitchen-RecipeBox.md\n````\n{CARD_TEXT}\n````\n"
COST = {"qwen": {"qwenMinutes": 0.5}, "gemini": {"geminiTokens": 20}, "claude": {"claudeTokens": 10}}


class FakeAgent:
    """Answers every job with `outputs[role]`, passing unless the role is in `failing`; records what it was sent."""

    def __init__(self, name, ran, outputs=None, failing=(), handing_off=()):
        self.name, self.ran, self.outputs, self.failing, self.handing_off = name, ran, outputs or {}, failing, handing_off

    def run(self, job):
        self.ran.append((job.role, self.name, job))
        output = self.outputs.get(job.role, f"{self.name} did the {job.role}.")
        ok = job.role not in self.failing and job.role not in self.handing_off
        result = contract.result(self.name, job, output, [contract.check(f"{self.name} {job.role}", ok)], 0.5,
                                 COST[self.name])
        if job.role in self.handing_off:
            result.log["result"] = "handed off"
        return result


class Rig:
    """A folder with Ben's file, the runner's copy, a card, Planner's actions, and faked agents, commands and writes."""

    def __init__(self, tmp_path, ben=None, failing_commands=(), failing_roles=(), handing_off=(), set_work=True):
        self.folder = tmp_path
        (tmp_path / "src/planner").mkdir(parents=True)
        (tmp_path / "src/planner/workActions.ts").write_text(
            "export interface WorkActions {\n  setWork(taskId: string, work: WorkOrder): boolean\n}\n" if set_work else "")
        (tmp_path / "spec/cards").mkdir(parents=True)
        (tmp_path / "spec/cards/kitchen-RecipeBox.md").write_text(CARD_TEXT)
        self.ben_path, self.copy_path = tmp_path / "planner.json", tmp_path / "planner-claude.json"
        self.ben_path.write_text(json.dumps(ben or sample()))
        self.copy_path.write_text(json.dumps({"version": 1, "lists": [], "tasks": [], "areas": [], "plans": [], "settings": {}}))
        self.log = tmp_path / "logs" / "runner-log.jsonl"
        self.usage = tmp_path / "logs" / "claude-usage.json"   # never the Mac's own reading
        self.ran, self.commands, self.writes, self.clock = [], [], [], 0
        self.failing_commands, self.failing_roles, self.handing_off = failing_commands, failing_roles, handing_off

    def agent(self, name):
        return FakeAgent(name, self.ran, {"cards": CARDS_DOC, "test": WALKTHROUGH, "review": "Built and checked."}, self.failing_roles,
                         self.handing_off)

    def command(self, cmd, cwd):
        self.commands.append((cmd, cwd))
        return (1, "it broke") if cmd[-1] in self.failing_commands else (0, f"{cmd[-1]} output")

    def write(self, calls, planner, own_copy):
        """Does what planner_edit.ts prepare and write would: the task's work, newer, into the runner's copy."""
        self.writes.append(copy.deepcopy(calls))
        self.clock += 1
        data, ben = json.loads(own_copy.read_text()), json.loads(planner.read_text())
        for call in calls:
            title, work = call["args"][0]["task"], call["args"][1]
            record = next(t for t in [*data["tasks"], *ben["tasks"]] if t["title"] == title)
            record = {**record, "work": work, "updatedAt": f"2026-12-22T10:00:{self.clock:02d}.000Z"}
            data["tasks"] = [t for t in data["tasks"] if t["id"] != record["id"]] + [record]
        own_copy.write_text(json.dumps(data))

    def run(self, **more):
        return work_runner.one_pass(self.ben_path, [], self.copy_path, get_agent=self.agent, run_command=self.command,
                                    write_progress=self.write, log_path=self.log, folder=self.folder,
                                    usage=self.usage, **more)

    def task(self, title=TITLE):
        tasks, _ = work_runner.read_planner(self.ben_path, [self.copy_path])
        return next(t for t in tasks if t["title"] == title)

    def lines(self):
        return [json.loads(line) for line in self.log.read_text().splitlines()]


def sample():
    return json.loads(FIXTURE.read_text())


def passed_step(role, agent):
    return {"role": role, "agent": agent, "attempts": 1, "minutes": 1, "result": "passed", "at": "2026-12-21T09:00:00Z"}


def task_like(title, steps=(), documents=(), **more):
    t = copy.deepcopy(sample()["tasks"][0])
    t.update({"id": title.lower().replace(" ", "-"), "title": title, **more})
    t["work"].update(steps=list(steps), documents=list(documents))
    return t


def waiting_task(n):
    return task_like(f"Waiting task {n}", [passed_step("build", "qwen"), passed_step("test", "gemini")],
                     [{"type": "build review", "round": 1, "body": "B", "submittedAt": "x", "by": "claude"}])


def sent_back_task():
    t = waiting_task(0)
    t.update(id=sample()["tasks"][0]["id"], title=TITLE)
    t["decisions"] = [{"documentType": "build review", "round": 1, "answer": "send back", "at": "2026-12-21T10:00:00Z",
                       "fingerprint": work_order.fingerprint("B"),
                       "comments": [{"line": 1, "text": "B", "comment": "Make the box blue."}]}]
    return t


def with_tasks(*tasks):
    ben = sample()
    ben["tasks"] = list(tasks) + ben["tasks"][1:]
    return ben


# Reading and merging Ben's file and the copies

def test_the_newest_record_wins_but_decisions_and_agent_settings_come_only_from_bens_file():
    ben = sample()
    ben["tasks"][0]["decisions"] = [{"documentType": "cards", "round": 1, "answer": "approve", "fingerprint": "f", "at": "t"}]
    theirs = copy.deepcopy(ben)
    theirs["tasks"][0].update(updatedAt="2026-12-22T00:00:00.000Z", notes="Newer.", decisions=[])
    theirs["tasks"][1].update(updatedAt="2026-01-01T00:00:00.000Z", notes="Older.")
    theirs["settings"]["agents"] = {"paused": True}
    merged = work_merge.merge_tasks(ben, [theirs])
    assert merged[0]["notes"] == "Newer." and merged[0]["decisions"] == ben["tasks"][0]["decisions"]
    assert merged[1]["notes"] == ben["tasks"][1]["notes"]
    assert work_merge.merge(ben, [theirs])[1]["paused"] is False


def test_a_tie_goes_to_bens_record():
    ben, theirs = sample(), sample()
    theirs["tasks"][0]["notes"] = "Same time, the copy's."
    assert work_merge.merge_tasks(ben, [theirs])[0]["notes"] == ben["tasks"][0]["notes"]


def test_a_copy_never_brings_decisions_for_a_task_ben_has_none_for():
    ben, theirs = sample(), sample()
    theirs["tasks"][0].update(updatedAt="2026-12-22T00:00:00.000Z", decisions=[{"answer": "approve"}])
    assert "decisions" not in work_merge.merge_tasks(ben, [theirs])[0]


def test_read_planner_reads_bens_file_and_by_default_every_copy_beside_it(tmp_path):
    ben, theirs = sample(), sample()
    theirs["tasks"][0].update(updatedAt="2026-12-22T00:00:00.000Z", notes="From the Gemini copy.")
    (tmp_path / "planner.json").write_text(json.dumps(ben))
    (tmp_path / "planner-gemini.json").write_text(json.dumps(theirs))
    tasks, settings = work_runner.read_planner(tmp_path / "planner.json")
    assert tasks[0]["notes"] == "From the Gemini copy." and settings["waitingLimit"] == 5
    tasks, _ = work_runner.read_planner(tmp_path / "planner.json", [])
    assert tasks[0]["notes"] == ben["tasks"][0]["notes"]


# What runs and what waits

def test_paused_skips_everything(tmp_path):
    ben = sample()
    ben["settings"]["agents"]["paused"] = True
    rig = Rig(tmp_path, ben)
    assert rig.run() == [] and rig.ran == [] and rig.writes == [] and not rig.log.exists()


def test_a_work_order_on_a_task_outside_the_development_areas_is_left_alone_and_said_so(tmp_path):
    """"Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"."""
    ben = sample()
    ben["lists"] = [{**l, "areaId": "home"} for l in ben["lists"]]
    ben["settings"]["devAreas"] = ["apps"]
    rig, summary = Rig(tmp_path, ben), {}
    assert rig.run(summary=summary) == [] and rig.ran == [] and rig.writes == []
    assert summary["not development"] == [t["title"] for t in ben["tasks"] if t.get("work")]
    assert "left alone, not in a development area: " in work_runner.pass_line("now", summary, [])


def test_a_reopened_task_waits_until_planner_has_put_its_documents_back(tmp_path):
    """"Planner: keep finished work orders' documents outside the main Planner file": with no text there is no brief."""
    ben = sample()
    for t in ben["tasks"]:
        if t.get("work"):
            t["work"]["documents"] = [{"type": "cards", "round": 1, "body": "", "submittedAt": "2026-12-20T00:00:00Z", "by": "claude",
                                       "moved": {"fingerprint": "0", "name": "Brief", "taskId": t["id"]}}]
    rig, summary = Rig(tmp_path, ben), {}
    assert rig.run(summary=summary) == [] and rig.ran == [] and rig.writes == []
    assert "waiting for Planner to put the documents back: " in work_runner.pass_line("now", summary, [])


def test_with_no_development_areas_chosen_every_work_order_runs_as_before(tmp_path):
    rig = Rig(tmp_path, sample())
    rig.run()
    assert rig.ran != []


def test_no_new_build_starts_while_the_waiting_limit_is_reached_but_other_steps_still_run(tmp_path):
    ben = sample()
    ben["settings"]["agents"]["waitingLimit"] = 2
    ben["tasks"] += [waiting_task(1), waiting_task(2), task_like("Needs review", waiting_task(0)["work"]["steps"])]
    rig = Rig(tmp_path, ben)
    rig.run()
    assert [(role, job.task) for role, _, job in rig.ran] == [("review", "Needs review")]


def test_a_review_in_the_same_pass_counts_towards_the_waiting_limit(tmp_path):
    ben = sample()
    review = task_like("Needs review", waiting_task(0)["work"]["steps"])
    ben["tasks"] = [review, *ben["tasks"], *(waiting_task(n) for n in range(4))]
    rig = Rig(tmp_path, ben)
    rig.run()
    assert [(role, job.task) for role, _, job in rig.ran] == [("review", "Needs review")]


def test_below_the_waiting_limit_the_build_starts(tmp_path):
    ben = sample()
    ben["tasks"] += [waiting_task(1)]
    rig = Rig(tmp_path, ben)
    rig.run()
    assert [(role, name) for role, name, _ in rig.ran] == [("build", "qwen")]


def test_done_and_deleted_tasks_are_left_alone(tmp_path):
    rig = Rig(tmp_path, with_tasks(task_like("Done one", done=True), task_like("Deleted one", deleted=True)))
    rig.run()
    assert rig.ran == [] and rig.writes == []


def test_a_sent_back_task_waits_unless_the_pass_acts_on_decisions(tmp_path):
    rig = Rig(tmp_path, with_tasks(sent_back_task()))
    rig.run()
    assert rig.ran == [] and rig.writes == []


# The write path is checked before any agent runs

def test_with_no_set_work_action_in_planner_the_runner_refuses_to_start_and_runs_no_agent(tmp_path, capsys):
    rig = Rig(tmp_path, set_work=False)
    with pytest.raises(work_runner.WritePathMissing, match="setWork"):
        rig.run()
    assert rig.ran == [] and rig.writes == []
    assert work_runner.main(["--once", "--planner", str(rig.ben_path), "--folder", str(tmp_path)]) == 2
    assert "setWork" in capsys.readouterr().err


def test_the_real_planner_sources_are_searched_for_the_action():
    assert work_runner.missing_actions(work_runner.ROOT, ["save"]) == []
    assert work_runner.missing_actions(work_runner.ROOT, ["noSuchAction"]) == ["noSuchAction"]


# One task's failure never stops the rest

def test_a_task_that_fails_is_logged_and_the_pass_goes_on(tmp_path):
    rig = Rig(tmp_path, with_tasks(task_like("Breaks"), task_like("Works")))
    agent = rig.agent

    def get_agent(name):
        a = agent(name)
        run = a.run
        a.run = lambda job: (_ for _ in ()).throw(OSError("the model fell over")) if job.task == "Breaks" else run(job)
        return a
    rig.agent = get_agent
    lines = rig.run()
    assert [l["task"] for l in lines] == ["Works"] and [w[0]["args"][0]["task"] for w in rig.writes] == ["Works"]
    error = next(l for l in rig.lines() if l["task"] == "Breaks")
    assert "the model fell over" in error["error"] and error["role"] == "build"


# Each pass says what it did, for the LaunchAgent's log

def test_a_pass_line_says_when_how_many_work_orders_and_nothing_to_run():
    assert work_runner.pass_line("2026-12-23T01:00:00Z", {"work orders": 3}, []) == \
        "2026-12-23T01:00:00Z work_runner: 3 work orders, nothing to run"


def test_a_pass_line_names_each_step_it_ran():
    lines = [{"task": "A", "role": "build", "agent": "qwen", "result": "failed"},
             {"task": "B", "role": "test", "agent": "gemini", "result": "passed"}]
    assert work_runner.pass_line("T", {"work orders": 2}, lines) == \
        'T work_runner: 2 work orders, ran build by qwen on "A" (failed); test by gemini on "B" (passed)'


def test_a_paused_pass_says_so():
    assert work_runner.pass_line("T", {"paused": True}, []) == "T work_runner: paused, nothing to run"


def test_one_pass_counts_the_work_orders_it_saw(tmp_path):
    rig, summary = Rig(tmp_path), {}
    rig.run(summary=summary)
    assert summary == {"work orders": 1}


def test_the_every_loop_prints_one_flushed_line_for_each_pass_even_when_nothing_runs(tmp_path, monkeypatch):
    printed, passes = [], []

    def one_pass(*a, summary, **k):
        passes.append(1)
        summary["work orders"] = 2
        return []

    class Stop(Exception):
        pass
    monkeypatch.setattr(work_runner, "one_pass", one_pass)
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    monkeypatch.setattr(work_runner.contract, "now", lambda: "T")
    monkeypatch.setattr("builtins.print", lambda *a, **k: printed.append((" ".join(map(str, a)), k.get("flush"))))
    sleeps = []
    monkeypatch.setattr(work_runner.time, "sleep", lambda s: None if sleeps.append(s) or len(sleeps) < 2 else (_ for _ in ()).throw(Stop()))
    with pytest.raises(Stop):
        work_runner.main(["--planner", str(tmp_path / "p.json"), "--log", str(tmp_path / "l.jsonl")])
    assert printed == [("T work_runner: 2 work orders, nothing to run", True)] * 2


def test_the_every_loop_never_dies_on_an_error(tmp_path, monkeypatch, capsys):
    calls = []

    def one_pass(*a, **k):
        calls.append(1)
        if len(calls) == 1:
            raise ValueError("Ben's file is half written")
        return []

    class Stop(Exception):
        pass
    monkeypatch.setattr(work_runner, "one_pass", one_pass)
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    monkeypatch.setattr(work_runner.time, "sleep", lambda s: None if len(calls) < 2 else (_ for _ in ()).throw(Stop()))
    with pytest.raises(Stop):
        work_runner.main(["--planner", str(tmp_path / "p.json"), "--log", str(tmp_path / "l.jsonl")])
    assert len(calls) == 2 and "half written" in capsys.readouterr().err


# Trusting a build or a fix

def test_a_build_passes_only_when_the_agent_and_every_trust_check_pass(tmp_path):
    rig = Rig(tmp_path, failing_commands=("lint",))
    rig.run()
    work = rig.task()["work"]
    assert work["steps"][-1]["result"] == "failed" and "lint" in work["steps"][-1]["note"]
    names = {c["name"]: c["passed"] for c in work["checks"]}
    assert names["lint"] is False and names["tests"] and names["typecheck"] and names["build"] and names["browser tests"]


def test_the_trust_checks_run_the_projects_own_scripts_in_the_folder_and_keep_their_output(tmp_path):
    scripts = json.loads(PACKAGE.read_text())["scripts"]
    rig = Rig(tmp_path)
    rig.run()
    assert len(rig.commands) == len(work_runner.TRUST_CHECKS) == 6
    for cmd, cwd in rig.commands:
        assert (cmd[:2] == ["npm", "run"] and cmd[2] in scripts or cmd == PROVENANCE) and cwd == tmp_path
    outputs = {c["name"]: c["output"] for c in rig.task()["work"]["checks"]}
    assert outputs["tests"] == "test output" and outputs["browser tests"] == "e2e output"


def test_a_failed_build_by_the_agent_runs_no_trust_checks_and_fails(tmp_path):
    rig = Rig(tmp_path, failing_roles=("build",))
    rig.run()
    assert rig.commands == [] and rig.task()["work"]["steps"][-1]["result"] == "failed"


def test_acting_on_decisions_a_sent_back_build_is_fixed_with_bens_comments_trust_checked_tested_and_reviewed_again(tmp_path):
    rig = Rig(tmp_path, with_tasks(sent_back_task()))
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"test": WALKTHROUGH, "review": AGAIN})
    rig.run(act_on_decisions=True)
    (role, name, job), = rig.ran
    assert (role, name, job.round) == ("fix", "claude", 1) and "Make the box blue." in job.prompt
    assert len(rig.commands) == 6 and rig.task()["work"]["steps"][-1]["result"] == "passed"
    rig.run(act_on_decisions=True)
    assert rig.ran[-1][0] == "test" and rig.ran[-1][1] != "claude" and rig.ran[-1][2].round == 2
    assert "Make the box blue." in rig.ran[-1][2].prompt and "Write the walkthrough afresh" in rig.ran[-1][2].prompt
    rig.run(act_on_decisions=True)
    assert rig.ran[-1][:2] == ("review", "claude") and rig.ran[-1][2].round == 2
    walked = [d for d in rig.task()["work"]["documents"] if d["type"] == "walkthrough"]
    assert walked[-1]["round"] == 2
    review = [d for d in rig.task()["work"]["documents"] if d["type"] == "build review"]
    assert [d["round"] for d in review] == [1, 2]
    assert work_order.stage(rig.task()) == "waiting for Ben"


def test_the_mac_runner_acts_on_decisions_so_a_sent_back_build_never_gets_stuck(tmp_path, monkeypatch):
    """"Build queue: a build Ben sends back is fixed, checked and returned to him without getting stuck"."""
    seen = []
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    monkeypatch.setattr(work_runner, "publish_reviews", lambda *a: [])
    monkeypatch.setattr(work_runner, "release_to_main", lambda *a: [])
    monkeypatch.setattr(work_runner.claude_limits, "poll", lambda **k: None)
    monkeypatch.setattr(work_runner, "one_pass", lambda *a, **k: seen.append(k["act_on_decisions"]) or [])
    assert work_runner.main(["--once", "--planner", str(tmp_path / "planner.json"), "--copies"]) == 0
    assert seen == [True]


def test_a_fix_whose_checks_fail_is_recorded_as_failed(tmp_path):
    rig = Rig(tmp_path, with_tasks(sent_back_task()), failing_roles=("fix",))
    rig.run(act_on_decisions=True)
    assert (rig.task()["work"]["steps"][-1]["role"], rig.task()["work"]["steps"][-1]["result"]) == ("fix", "failed")


def test_a_fix_never_puts_the_approved_cards_back_over_an_earlier_fix(tmp_path, monkeypatch):
    import work_take
    wrote = []
    monkeypatch.setattr(work_take.work_cards, "write_approved", lambda task, folder: wrote.append(task["title"]))
    Rig(tmp_path, with_tasks(sent_back_task())).run(act_on_decisions=True)
    assert wrote == []


def test_a_fix_waits_while_claude_is_over_its_limit_says_so_once_and_then_runs(tmp_path):
    """"Build queue: a build or fix never goes to an agent that cannot change files"."""
    rig = Rig(tmp_path, with_tasks(sent_back_task()))
    high_reading(rig, 0.93)
    rig.run(act_on_decisions=True)
    rig.run(act_on_decisions=True)
    said = [c for c in rig.task()["work"]["checks"] if c["name"] == work_order.WAITING_FOR_CLAUDE]
    assert rig.ran == [] and len(rig.writes) == 1 and len(said) == 1
    high_reading(rig, 0.01)
    rig.run(act_on_decisions=True)
    assert [(role, name) for role, name, _ in rig.ran] == [("fix", "claude")]
    assert work_order.WAITING_FOR_CLAUDE not in [c["name"] for c in rig.task()["work"]["checks"]]


def test_a_task_whose_agents_are_all_out_of_tries_is_told_to_ben_once(tmp_path):
    data = with_tasks(sent_back_task())
    gone = {"role": "fix", "agent": "claude", "attempts": 3, "minutes": 0, "result": "handed off", "at": "2026-12-22T09:00:00Z", "note": "tries ran out"}
    data["tasks"][0]["work"]["steps"].append(gone)
    rig = Rig(tmp_path, data)
    rig.run(act_on_decisions=True)
    rig.run(act_on_decisions=True)
    said = [c for c in rig.task()["work"]["checks"] if c["name"] == work_order.STOPPED]
    assert rig.ran == [] and len(rig.writes) == 1 and len(said) == 1 and "the fix step" in said[0]["output"]


def git_folder(path):
    for args in (["init", "-q"], ["add", "-A"], ["-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "start"]):
        subprocess.run(["git", "-C", str(path), *args], check=True)


@pytest.mark.parametrize("changes", [False, True])
def test_a_fix_that_changes_no_file_is_not_passed_and_its_reply_is_kept(tmp_path, changes):
    """"Build queue: a build or fix never goes to an agent that cannot change files": on 2026-12-25 a fix by Gemini passed with nothing changed, since the old code passed every check."""
    task = sent_back_task()
    (tmp_path / "app.txt").write_text("old")
    git_folder(tmp_path)

    class Fixer:
        def run(self, job):
            if changes:
                (tmp_path / "new.txt").write_text("fixed")
            return contract.result("claude", job, "Nothing is wrong here.", [contract.check("claude replied", True)], 1, {})

    ran = []
    work, line = work_runner.run_step(task, "fix", {}, lambda name: Fixer(), lambda cmd, cwd: ran.append(cmd) or (0, ""), tmp_path)
    assert line["passed"] is changes and bool(ran) is changes
    if not changes:
        assert "changed no file" in work["steps"][-1]["note"] and "Nothing is wrong here." in work["steps"][-1]["note"]


# Handing off

def test_an_agent_that_hands_off_is_recorded_so_and_the_next_on_the_ladder_takes_over(tmp_path):
    rig = Rig(tmp_path, handing_off=("build",))
    rig.run()
    assert rig.task()["work"]["steps"][-1]["result"] == "handed off" and rig.commands == []
    rig.handing_off = ()
    rig.run()
    assert [(role, name) for role, name, _ in rig.ran] == [("build", "qwen"), ("build", "claude")]


def test_when_the_tries_run_out_one_hand_off_is_recorded_once(tmp_path):
    t = task_like(TITLE, [{**passed_step("build", "qwen"), "result": "failed"}] * work_order.MAX_ATTEMPTS)
    t["id"] = sample()["tasks"][0]["id"]
    ben = with_tasks(t)
    ben["settings"]["agents"]["roles"]["build"] = ["qwen"]
    rig = Rig(tmp_path, ben)
    rig.run()
    rig.run()
    steps = rig.task()["work"]["steps"]
    assert rig.ran == [] and len(rig.writes) == 2 and len(steps) == work_order.MAX_ATTEMPTS + 1   # the second says it stopped
    assert steps[-1]["result"] == "handed off" and steps[-1]["agent"] == "qwen" and "tries" in steps[-1]["note"]


def test_both_runners_take_a_step_through_one_function_that_hands_off_when_the_tries_run_out():
    failed = [{**passed_step("build", "qwen"), "result": "failed"}] * work_order.MAX_ATTEMPTS
    t = task_like(TITLE, failed)
    ran = []
    taken = work_runner.take_step(t, work_order.agent_settings(None), get_agent=lambda n: FakeAgent(n, ran),
                                  run=lambda cmd, cwd: pytest.fail("a check ran"), folder=work_runner.ROOT)
    role, work, line = taken
    assert ran == [] and role == "build" and work["steps"][-1]["result"] == "handed off"
    assert line["result"] == "handed off"
    role, work, line = work_runner.take_step({**t, "work": work}, work_order.agent_settings(None),
                                             get_agent=lambda n: FakeAgent(n, ran), run=lambda cmd, cwd: (0, "ok"),
                                             folder=work_runner.ROOT)
    assert [(r, n) for r, n, _ in ran] == [("build", "claude")] and line["passed"]
    assert work_runner.take_step(t, None, get_agent=None, run=None, folder=work_runner.ROOT,
                                 allowed=lambda role: False) is None


def test_the_build_and_fix_prompts_tell_claude_how_to_keep_provenance_and_other_agents_not():
    t = {"title": TITLE, "specCards": "kitchen-RecipeBox", "work": {}}
    for role in ("build", "fix"):
        for name in ("claude", "claude-cloud"):
            prompt = work_prompts.prompt_for(role, t, 1, agent=name)
            assert "spec/card_code.py" in prompt and "spec/qwen_build.py spec/cards/kitchen-RecipeBox.md" in prompt
        assert "card_code.py" not in work_prompts.prompt_for(role, t, 1, agent="qwen")
    assert "card_code.py" not in work_prompts.prompt_for("review", t, 1, agent="claude")


def test_a_build_is_trusted_only_when_every_file_under_src_matches_its_card():
    assert ("provenance", PROVENANCE) in work_runner.TRUST_CHECKS


def test_a_build_whose_src_files_do_not_match_their_cards_fails_and_is_tried_again(tmp_path):
    rig = Rig(tmp_path, failing_commands=(PROVENANCE[-1],))
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert (step["role"], step["result"]) == ("build", "failed") and "provenance" in step["note"]
    assert work_order.next_step(rig.task()) == "build"


def test_claude_building_builds_each_card_here_through_the_card_commands_with_no_scratch_copy():
    t = {"title": TITLE, "specCards": "kitchen-RecipeBox", "work": {}}
    for role in ("build", "fix"):
        prompt = work_prompts.prompt_for(role, t, 1, agent="claude")
        assert "python3 spec/card_code.py spec/cards/kitchen-RecipeBox.md" in prompt
        assert "python3 spec/qwen_build.py spec/cards/kitchen-RecipeBox.md" in prompt
        assert "scratch copy" not in prompt.replace("Make no scratch copy", "")
        assert "Make no scratch copy" in prompt and "resets this checkout" in prompt
        assert "Never leave a change under src/ that qwen_build.py did not make" in prompt and "fails the build" in prompt


def test_claudes_build_is_given_the_card_its_file_its_tests_and_the_last_errors_and_told_to_read_nothing_else(tmp_path):
    """"Build queue: Claude's build step is sent only the failing card and its errors": a Claude build step cost about
    1.1 million tokens, mostly re-reading the repository, so everything it needs is in the prompt."""
    (tmp_path / "spec/cards").mkdir(parents=True)
    (tmp_path / "spec/cards/kitchen-RecipeBox.md").write_text(
        "# kitchen-RecipeBox\n\n**File:** `src/kitchen/RecipeBox.tsx`\n**Tests:** `tests/kitchen-RecipeBox.test.tsx`\n\nShows recipes.\n")
    for name, text in (("src/kitchen/RecipeBox.tsx", "export const box = 1\n"), ("tests/kitchen-RecipeBox.test.tsx", "it('box', () => {})\n")):
        (tmp_path / name).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / name).write_text(text)
    failed = {"name": "unit tests", "passed": False, "at": "x", "output": "expected 2, got 1 in tests/kitchen-RecipeBox.test.tsx"}
    t = {"title": TITLE, "specCards": "kitchen-RecipeBox", "work": {"checks": [failed], "steps": [{"role": "build", "agent": "qwen", "result": "failed"}]}}
    prompt = work_prompts.prompt_for("build", t, 1, agent="claude", folder=tmp_path)
    for part in ("Shows recipes.", "export const box = 1", "it('box', () => {})", "expected 2, got 1", "unit tests"):
        assert part in prompt
    assert "Read no other file" in prompt
    assert "Read no other file" not in work_prompts.prompt_for("build", t, 1, agent="qwen", folder=tmp_path)


BROKEN = ("kitchen-RecipeBox.md: The card's tests have type errors of their own; fix them before running the model:\n"
          "tests/kitchen-RecipeBox.test.ts(25,37): error TS7006: Parameter 't' implicitly has an 'any' type.")


def broken_tests_rig(tmp_path):
    ben = sample()
    ben["tasks"][0]["work"]["roles"] = {"cards": "claude", "build": "qwen"}
    ben["tasks"][0]["work"]["documents"] = [{"type": "cards", "round": 1, "body": CARDS_DOC, "submittedAt": "t", "by": "claude"}]
    rig = Rig(tmp_path, ben)
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"cards": CARDS_DOC, "build": BROKEN}, failing=("build",))
    return rig


def test_a_build_stopped_by_the_cards_own_test_errors_goes_back_to_the_cards_author_with_the_error(tmp_path):
    rig = broken_tests_rig(tmp_path)
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert step["role"] == "build" and step["result"] == "failed"
    assert step["note"].startswith(work_order.BACK_TO_CARDS) and "TS7006" in step["note"]
    assert work_order.next_step(rig.task()) == "cards"
    rig.run()
    role, agent, job = rig.ran[-1]
    assert (role, agent, job.round) == ("cards", "claude", 2)
    assert "TS7006" in job.prompt and "every file again" in job.prompt
    assert [d["round"] for d in rig.task()["work"]["documents"] if d["type"] == "cards"] == [1, 2]
    assert work_order.next_step(rig.task()) == "build"


def test_an_ordinary_build_failure_stays_with_the_build(tmp_path):
    rig = Rig(tmp_path, failing_roles=("build",))
    rig.run()
    assert not rig.task()["work"]["steps"][-1]["note"].startswith(work_order.BACK_TO_CARDS)
    assert work_order.next_step(rig.task()) == "build"


# Documents and prompts

def test_a_walkthrough_without_its_three_parts_fails_the_test_and_sends_no_document(tmp_path):
    rig = Rig(tmp_path, with_tasks(task_like(TITLE, [passed_step("build", "qwen")], id=sample()["tasks"][0]["id"])))
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"test": "## What to open\nThe page."})
    rig.run()
    work = rig.task()["work"]
    assert work["steps"][-1]["result"] == "failed" and work["documents"] == []


def test_the_tester_is_sent_the_card_text_and_the_last_trust_check_output(tmp_path):
    rig = Rig(tmp_path, failing_commands=("lint",))
    rig.run()
    rig.failing_commands = ()
    work = rig.task()["work"]
    work["steps"][-1]["result"] = "passed"   # as if the build had passed with the lint output kept
    prompt = work_prompts.prompt_for("test", {**rig.task(), "work": work}, 1, cards={"kitchen-RecipeBox": CARD_TEXT})
    assert all(part in prompt for part in work_prompts.WALKTHROUGH_PARTS)
    assert CARD_TEXT in prompt and "it broke" in prompt and "test output" in prompt


def test_the_runner_reads_the_cards_for_the_tester(tmp_path):
    rig = Rig(tmp_path)
    rig.run()
    rig.run()
    role, name, job = rig.ran[-1]
    assert (role, name) == ("test", "gemini") and CARD_TEXT in job.prompt and "e2e output" in job.prompt


def test_trust_check_output_in_the_testers_prompt_is_trimmed():
    t = task_like(TITLE)
    t["work"]["checks"] = [{"name": "tests", "passed": False, "output": "x" * 10000, "at": "2026-12-22T10:00:00Z"}]
    assert len(work_prompts.prompt_for("test", t, 1)) < 5000


def test_the_fix_prompt_carries_bens_comments_and_the_review_prompt_the_walkthrough():
    t = sent_back_task()
    assert "Make the box blue." in work_prompts.prompt_for("fix", t, 1)
    t["work"]["documents"].append({"type": "walkthrough", "round": 1, "body": WALKTHROUGH, "submittedAt": "y", "by": "gemini"})
    assert WALKTHROUGH in work_prompts.prompt_for("review", t, 2)


def test_the_review_is_asked_for_the_short_parts_planner_lays_out_and_the_walkthrough_for_few_steps():
    prompt = work_prompts.prompt_for("review", sent_back_task(), 2)
    assert all(f"## {part}\n" in prompt for part in ("Summary", "Recommendation", "Check before you answer", "What was built", "Details"))
    assert "at most two plain sentences" in prompt and "at most three bullets" in prompt
    assert "at most five short steps" in work_prompts.prompt_for("test", sent_back_task(), 1)
    # Planner finds the parts by these names
    reader = (pathlib.Path(__file__).parent.parent / "src/planner/buildReview.ts").read_text()
    assert all(f"'{part.lower()}'" in reader for part in work_prompts.REVIEW_PARTS if part != "Details")


def test_a_later_rounds_review_opens_with_what_ben_asked_for_and_the_first_rounds_does_not():
    t = sent_back_task()
    later, first = work_prompts.prompt_for("review", t, 2), work_prompts.prompt_for("review", t, 1)
    assert "Make the box blue." in later and f"## {review_text.ASKED}\n## {review_text.CHANGED}" in later and "before the others" in later
    assert review_text.ASKED not in first and "sent round" not in work_prompts.prompt_for("test", t, 1)
    reader = (pathlib.Path(__file__).parent.parent / "src/planner/buildReview.ts").read_text()
    assert f"'{review_text.ASKED.lower()}'" in reader


@pytest.mark.parametrize("body, missing", [
    (AGAIN, []), (AGAIN.replace("- Done: the", "- **Not done:** the"), []),
    (AGAIN.replace("Done: ", ""), [review_text.ASKED]), ("## Summary\nIt works.", [review_text.ASKED, review_text.CHANGED]),
])
def test_a_later_review_must_say_whether_each_point_was_done_and_what_changed(body, missing):
    assert review_text.missing(body) == missing
    found = work_step.review_check("review", body, 2)
    assert found[0]["passed"] == (not missing) and work_step.review_check("review", body, 1) == []


def test_a_comment_on_the_whole_build_reaches_the_fixer_as_such():
    t = sent_back_task()
    t["decisions"][-1]["comments"] = [{"line": 0, "text": "", "comment": "Bigger buttons."}]
    assert "- on the whole build: Bigger buttons." in work_prompts.prompt_for("fix", t, 1)


def test_cards_sent_back_are_written_again_as_the_next_round(tmp_path):
    t = task_like(TITLE, documents=[{"type": "cards", "round": 1, "body": "C", "submittedAt": "x", "by": "claude"}],
                  id=sample()["tasks"][0]["id"])
    t["work"]["touchesSavedData"] = True
    t["decisions"] = [{"documentType": "cards", "round": 1, "answer": "send back", "fingerprint": "f", "at": "z"}]
    rig = Rig(tmp_path, with_tasks(t))
    rig.run()
    assert rig.ran[0][0] == "cards" and rig.ran[0][2].round == 2
    assert [d["round"] for d in rig.task()["work"]["documents"]] == [1, 2]


def test_the_card_paths_are_every_card_with_md_kept_or_added(tmp_path):
    assert work_prompts.card_paths({"specCards": "a.md\nb"}, tmp_path) == [tmp_path / "spec/cards/a.md", tmp_path / "spec/cards/b.md"]
    assert work_prompts.card_paths({}, tmp_path) == []


def test_what_was_there_is_kept_and_the_cost_and_minutes_add_up(tmp_path):
    old_step = {**passed_step("plan", "claude"), "role": "cards"}
    old_doc = {"type": "plan", "round": 1, "body": "The plan.", "submittedAt": "2026-12-21T08:00:00Z", "by": "claude"}
    old_check = {"name": "released", "passed": False, "at": "2026-12-21T08:00:00Z"}
    t = task_like(TITLE, [old_step], [old_doc], id=sample()["tasks"][0]["id"])
    t["work"].update(checks=[old_check], cost={"claudeTokens": 5, "geminiTokens": 7, "qwenMinutes": 1.5})
    rig = Rig(tmp_path, with_tasks(t))
    rig.run()
    work = rig.task()["work"]
    assert work["steps"][0] == old_step and work["documents"][0] == old_doc and work["checks"][0] == old_check
    assert len(work["steps"]) == 2 and work["steps"][1]["minutes"] == 0.5
    assert work["cost"] == {"claudeTokens": 5, "geminiTokens": 7, "qwenMinutes": 2.0, "qwenTokens": 0}


def test_every_time_is_utc_with_a_z_so_the_checks_sort():
    assert re.fullmatch(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ", contract.now())
    assert work_runner.utc_now is contract.now


# Writing progress and the log

def test_progress_goes_through_planner_edit_prepare_then_write(tmp_path):
    seen = []

    def run(argv):
        seen.append(argv)
        if argv[3] == "prepare":
            seen.append(json.loads(pathlib.Path(argv[6]).read_text()))
        return 0, ""
    calls = [{"call": "setWork", "args": [{"task": TITLE}, {"steps": []}]}]
    work_runner.planner_edit(calls, tmp_path / "planner.json", tmp_path / "planner-claude.json", run=run)
    prepare, written, write = seen
    assert prepare[:6] == ["node", "--experimental-strip-types", str(work_runner.PLANNER_EDIT), "prepare",
                           str(tmp_path / "planner.json"), str(tmp_path / "planner-claude.json")]
    assert written == calls
    assert write[3] == "write" and write[4] == prepare[7] and write[5] == str(tmp_path / "planner-claude.json")
    assert write[6:] == ["--backup-dir", str(work_runner.COPY_BACKUPS)]


def test_the_runners_copy_backups_are_kept_beside_its_log_not_in_a_temporary_folder():
    assert work_runner.COPY_BACKUPS == pathlib.Path.home() / "Library" / "Application Support" / "apps-runner" / "copy-backups"


def test_a_refused_write_raises(tmp_path):
    with pytest.raises(RuntimeError, match="changed since prepare"):
        work_runner.planner_edit([], tmp_path / "a.json", tmp_path / "planner-claude.json",
                                 run=lambda argv: (1, "your file has changed since prepare"))


def test_the_runners_copy_by_default_ends_planner_claude_json_beside_bens_file(tmp_path):
    assert work_runner.default_copy(tmp_path / "planner.json") == tmp_path / "planner-claude.json"


def test_the_log_lives_outside_the_repository_and_its_folder_is_made_when_first_written(tmp_path):
    assert work_runner.LOG == pathlib.Path.home() / "Library/Application Support/apps-runner/runner-log.jsonl"
    assert work_runner.ROOT not in work_runner.LOG.parents
    rig = Rig(tmp_path)
    rig.run()
    assert len(rig.lines()) == 1


def test_the_cli_does_one_pass_with_the_paths_it_is_given(tmp_path, monkeypatch):
    passes = []
    monkeypatch.setattr(work_runner, "one_pass", lambda *a, **k: passes.append((a, k)) or [])
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    assert work_runner.main(["--once", "--planner", str(tmp_path / "p.json"), "--log", str(tmp_path / "l.jsonl")]) == 0
    (planner, copies, own), more = passes[0]
    assert planner == tmp_path / "p.json" and own == tmp_path / "planner-claude.json" and more["log_path"] == tmp_path / "l.jsonl"


def test_each_pass_first_reads_claudes_usage_so_a_high_figure_moves_claude_steps_before_the_stream_says(tmp_path, monkeypatch):
    """"Build queue: see Claude running low before a limit is near": the pass after the reading sees Claude as low."""
    from agents import claude_limits
    text = (pathlib.Path(__file__).parent / "fixtures/claude-usage-command.txt").read_text().replace("35% used", "85% used")
    monkeypatch.setattr(claude_limits, "ask_usage", lambda argv: json.dumps({"result": text}))
    monkeypatch.setattr(claude_limits, "USAGE", tmp_path / "claude-usage.json")   # never the Mac's own reading
    monkeypatch.setattr(work_runner.agents.claude, "find_claude", lambda: "claude")
    monkeypatch.setattr(work_runner.time, "time", lambda: 1_798_087_200 - 3 * 3600)
    seen = []
    monkeypatch.setattr(work_runner, "one_pass", lambda *a, **k: seen.append(claude_limits.with_limits({}, 1_798_087_200 - 3 * 3600)) or [])
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    assert work_runner.main(["--once", "--planner", str(tmp_path / "p.json"), "--log", str(tmp_path / "l.jsonl")]) == 0
    assert seen == [{"claudeRunningLow": True}]


def test_each_pass_first_puts_work_orders_waiting_on_bens_build_review_onto_the_test_site(tmp_path, monkeypatch, capsys):
    """"Build queue: a work order waiting for review is built where Ben can open it"."""
    seen = []
    monkeypatch.setattr(work_runner, "publish_reviews", lambda planner, copy, folder: seen.append((planner, copy, folder)) or ["on the test site for review: A task"])
    monkeypatch.setattr(work_runner, "one_pass", lambda *a, **k: [])
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    assert work_runner.main(["--once", "--planner", str(tmp_path / "p.json"), "--folder", str(tmp_path)]) == 0
    assert seen == [(tmp_path / "p.json", tmp_path / "planner-claude.json", tmp_path)]
    assert "on the test site for review: A task" in capsys.readouterr().out


def test_each_pass_releases_to_main_when_ben_has_approved_it(tmp_path, monkeypatch, capsys):
    """"Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"."""
    seen = []
    monkeypatch.setattr(work_runner, "release_to_main", lambda planner, copy, folder: seen.append(folder) or ["released to main: 2 tasks"])
    monkeypatch.setattr(work_runner, "one_pass", lambda *a, **k: [])
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    assert work_runner.main(["--once", "--planner", str(tmp_path / "p.json"), "--folder", str(tmp_path)]) == 0
    assert seen == [tmp_path] and "released to main: 2 tasks" in capsys.readouterr().out


def built_before_provenance(tmp_path, failing_commands=()):
    """A task whose build passed before provenance was a trust check: its checks hold the other five only."""
    ben = sample()
    t = ben["tasks"][0]
    t["work"]["steps"] = [{**passed_step("build", "claude"), "at": "2026-12-22T22:54:45Z"}]
    t["work"]["checks"] = [{"name": name, "passed": True, "at": "2026-12-22T22:54:00Z"} for name in
                           ("tests", "typecheck", "lint", "build", "browser tests")]
    return Rig(tmp_path, ben, failing_commands=failing_commands)


def test_before_the_test_a_passed_build_is_re_checked_with_the_trust_checks_it_never_ran(tmp_path):
    rig = built_before_provenance(tmp_path, failing_commands=(PROVENANCE[-1],))
    rig.run()
    assert [cmd for cmd, _ in rig.commands] == [PROVENANCE] and rig.ran == []
    step = rig.task()["work"]["steps"][-1]
    assert (step["role"], step["agent"], step["result"]) == ("build", "claude", "failed")
    assert step["note"].startswith(work_order.RECHECK_FAILED) and "provenance" in step["note"]
    assert rig.task()["work"]["checks"][-1]["name"] == "provenance" and not rig.task()["work"]["checks"][-1]["passed"]
    assert work_order.stage(rig.task()) == "build" and work_order.next_step(rig.task()) == "build"
    rig.run()
    assert [(role, agent) for role, agent, _ in rig.ran] == [("build", "qwen")]


def test_a_re_check_that_passes_lets_the_test_go_ahead(tmp_path):
    rig = built_before_provenance(tmp_path)
    rig.run()
    assert [cmd for cmd, _ in rig.commands] == [PROVENANCE]
    assert [role for role, _, _ in rig.ran] == ["test"]


def test_a_build_that_ran_every_trust_check_is_not_re_checked(tmp_path):
    rig = Rig(tmp_path)
    rig.run()
    rig.commands.clear()
    rig.run()
    assert rig.commands == [] and [role for role, _, _ in rig.ran] == ["build", "test"]


# End to end: the sample work order from the fixture, pass after pass

def test_the_sample_work_order_is_built_tested_by_another_agent_reviewed_and_waits_for_ben(tmp_path):
    rig = Rig(tmp_path)
    ben_before = rig.ben_path.read_bytes()
    for _ in range(5):
        rig.run()

    assert [(role, name) for role, name, _ in rig.ran] == [("build", "qwen"), ("test", "gemini"), ("review", "claude")]
    task = rig.task()
    assert work_order.stage(task) == "waiting for Ben"

    work = task["work"]
    builder, tester = work["steps"][0]["agent"], work["steps"][1]["agent"]
    assert builder == "qwen" and tester == "gemini" and tester != builder
    assert [s["result"] for s in work["steps"]] == ["passed"] * 3 and all(s["attempts"] == 1 for s in work["steps"])
    walkthrough = next(d for d in work["documents"] if d["type"] == "walkthrough")
    assert walkthrough["by"] == "gemini" and walkthrough["round"] == 1
    assert all(part in walkthrough["body"] for part in work_prompts.WALKTHROUGH_PARTS)
    review = next(d for d in work["documents"] if d["type"] == "build review")
    assert review["by"] == "claude" and review["body"] == "Built and checked." and review["round"] == 1
    assert len(rig.commands) == 6
    assert work["cost"] == {"claudeTokens": 10, "geminiTokens": 20, "qwenMinutes": 0.5, "qwenTokens": 0}

    assert len(rig.writes) == 3
    for calls in rig.writes:
        assert len(calls) == 1 and calls[0]["call"] == "setWork" and calls[0]["args"][0] == {"task": TITLE}
        assert set(calls[0]["args"][1]) == {"roles", "steps", "checks", "cost", "documents"}
    assert [len(c[0]["args"][1]["steps"]) for c in rig.writes] == [1, 2, 3]
    assert rig.ben_path.read_bytes() == ben_before

    assert [(l["role"], l["agent"], l["passed"]) for l in rig.lines()] == [
        ("build", "qwen", True), ("test", "gemini", True), ("review", "claude", True)]


def test_a_claude_build_step_runs_headless_claude_allowed_to_edit(tmp_path, monkeypatch):
    """Ben's decision, 2026-12-22: Claude's build and fix steps run `claude -p --permission-mode acceptEdits`."""
    import agents
    from agents import claude
    calls = []
    monkeypatch.setattr(claude, "claude_bin", lambda: "/fake/claude")
    monkeypatch.setattr(claude, "call", lambda args, cwd: calls.append(args) or (0, json.dumps({"result": "Built."}), ""))
    task = {"id": "t1", "title": "A made-up task", "work": {"roles": {"build": "claude", "fix": "claude"}, "steps": [],
            "checks": [], "cost": {"claudeTokens": 0, "geminiTokens": 0, "qwenMinutes": 0}, "documents": []}}
    for role in ("build", "fix"):
        work_runner.run_step(task, role, {}, agents.get, lambda cmd, cwd: (True, ""), tmp_path)
    assert len(calls) == 2 and all(c[c.index("--permission-mode") + 1] == "acceptEdits" for c in calls)


def high_reading(rig, utilization, window="seven_day"):
    """A faked reading of one of Claude's windows, the weekly one unless named, as a headless run leaves it."""
    claude_limits.record([{"type": "rate_limit_event", "rate_limit_info": {
        "status": "allowed_warning", "rateLimitType": window, "utilization": utilization,
        "resetsAt": time.time() + 3600}}], rig.usage, time.time())


def test_a_high_claude_reading_moves_the_cards_and_a_review_assigned_to_claude_to_gemini(tmp_path):
    ben = sample()
    cards = task_like("Needs its cards")
    cards["work"].update(roles={"cards": "claude"}, touchesSavedData=True)
    review = task_like("Needs its review", [passed_step("build", "qwen"), passed_step("test", "gemini")],
                       [{"type": "walkthrough", "round": 1, "body": WALKTHROUGH, "submittedAt": "x", "by": "gemini"}])
    review["work"]["roles"] = {"review": "claude"}
    ben["tasks"] = [cards, review]
    rig = Rig(tmp_path, ben)
    high_reading(rig, 0.93)
    rig.run()
    assert [(role, name) for role, name, _ in rig.ran] == [("cards", "gemini"), ("review", "gemini")]


def test_below_the_limit_claudes_steps_stay_with_claude(tmp_path):
    ben = sample()
    cards = task_like("Needs its cards")
    cards["work"].update(roles={"cards": "claude"}, touchesSavedData=True)
    ben["tasks"] = [cards]
    rig = Rig(tmp_path, ben)
    high_reading(rig, 0.5, "five_hour")   # the weekly window has its own day's allowance, tested below
    rig.run()
    assert [(role, name) for role, name, _ in rig.ran] == [("cards", "claude")]


def test_once_the_weekly_figure_passes_todays_allowance_claudes_steps_go_to_gemini(tmp_path):
    """"Planner: allow Claude a share of its weekly limit each day": Ben's figure for today, from the Agents page."""
    today = time.strftime("%Y-%m-%d", time.localtime())
    for percent, agent in ((30, "gemini"), (40, "claude")):
        ben = sample()
        cards = task_like("Needs its cards")
        cards["work"].update(roles={"cards": "claude"}, touchesSavedData=True)
        ben["tasks"] = [cards]
        ben["settings"]["agents"] = {**(ben["settings"].get("agents") or {}), "claudeDayAllowance": {"date": today, "percent": percent}}
        rig = Rig(tmp_path / str(percent), ben)
        high_reading(rig, 0.35)
        rig.run()
        assert [(role, name) for role, name, _ in rig.ran] == [("cards", agent)], percent


DRIVE = ["test-simmowebadmin@example.com-planner.json", "test-simmowebadmin@example.com-planner-claude.json",
         "test-planner-qwen.json", "test-x-planner-gemini.json", "test-x-menu-planner.json", "test-x-trip-planner.json",
         "planner-claude.json.bak", "test-planner-notes.json"]


def test_the_copies_are_found_by_their_drive_names_and_no_other_apps_file_is_taken_for_one(tmp_path):
    for name in DRIVE:
        (tmp_path / name).write_text("{}")
    ben = tmp_path / DRIVE[0]
    own = work_runner.default_copy(ben)
    assert own == tmp_path / "test-simmowebadmin@example.com-planner-claude.json"   # the runner's own copy, as Drive names it
    assert work_runner.default_copies(ben, own) == [tmp_path / "test-planner-qwen.json", tmp_path / "test-x-planner-gemini.json"]


def test_with_no_copies_given_the_runner_reads_the_qwen_copy_by_its_drive_name(tmp_path, monkeypatch):
    for name in DRIVE[:3]:
        (tmp_path / name).write_text("{}")
    seen = {}
    monkeypatch.setattr(work_runner, "preflight", lambda folder: None)
    monkeypatch.setattr(work_runner, "one_pass", lambda planner, copies, own, **k: seen.update(copies=copies, own=own) or [])
    assert work_runner.main(["--once", "--planner", str(tmp_path / DRIVE[0])]) == 0
    assert seen == {"copies": [tmp_path / "test-planner-qwen.json"], "own": tmp_path / DRIVE[1]}


def test_a_card_the_runner_builds_goes_into_the_build_queue_and_the_queue_reports_idle(tmp_path):
    rig = Rig(tmp_path)
    rig.run()
    assert (tmp_path / "spec/queue.txt").read_text().splitlines() == ["kitchen-RecipeBox.md"]
    assert (tmp_path / "spec/queue-status.txt").read_text().splitlines()[-1] == "IDLE"


def test_a_build_that_fails_its_checks_adds_nothing_to_the_queue(tmp_path):
    rig = Rig(tmp_path, failing_commands=("lint",))
    rig.run()
    assert not (tmp_path / "spec/queue.txt").exists()


# A checkout per work order, building every card ("Build queue: a branch or worktree per work order, building every spec card")

def test_a_build_builds_every_card_the_task_names_and_queues_each(tmp_path):
    ben = sample()
    ben["tasks"][0]["specCards"] = "kitchen-RecipeBox\nkitchen-RecipeList"
    rig = Rig(tmp_path, ben)
    (tmp_path / "spec/cards/kitchen-RecipeList.md").write_text("# kitchen-RecipeList\nThe list of recipes.")
    rig.run()
    build = next(job for role, _, job in rig.ran if role == "build")
    assert [c.name for c in build.cards] == ["kitchen-RecipeBox.md", "kitchen-RecipeList.md"]
    assert (tmp_path / "spec/queue.txt").read_text().splitlines() == ["kitchen-RecipeBox.md", "kitchen-RecipeList.md"]


def test_each_work_order_runs_in_its_own_checkout_and_a_passing_step_is_committed_there(tmp_path):
    ben = sample()
    second = task_like("Add a shopping list", specCards="kitchen-RecipeBox")
    ben["tasks"].append(second)
    rig = Rig(tmp_path, ben)
    checkouts, commits = {}, []

    def workspace(task):
        path = tmp_path / "checkouts" / task["id"]
        if not path.exists():
            (path / "spec/cards").mkdir(parents=True)
            (path / "spec/cards/kitchen-RecipeBox.md").write_text(CARD_TEXT)
        checkouts[task["title"]] = path
        return path
    rig.run(workspace=workspace, commit=lambda path, title, what: commits.append((path, title, what)) or "abc1234")
    folders = {job.task: pathlib.Path(job.folder) for _, _, job in rig.ran}
    assert folders == {TITLE: checkouts[TITLE], "Add a shopping list": checkouts["Add a shopping list"]}
    assert len(set(folders.values())) == 2
    assert [c.name for c in next(j for r, _, j in rig.ran if j.task == TITLE).cards] == ["kitchen-RecipeBox.md"]
    assert next(j for r, _, j in rig.ran if j.task == TITLE).cards[0].parent == checkouts[TITLE] / "spec/cards"
    assert commits == [(checkouts[TITLE], TITLE, "build by qwen, round 1"),
                       (checkouts["Add a shopping list"], "Add a shopping list", "build by qwen, round 1")]
    assert [line["commit"] for line in rig.lines()] == ["abc1234", "abc1234"]


def test_a_step_that_fails_is_not_committed(tmp_path):
    commits = []
    rig = Rig(tmp_path, failing_commands=("lint",))
    rig.run(workspace=lambda task: tmp_path, commit=lambda *a: commits.append(a))
    assert commits == [] and "commit" not in rig.lines()[0]


def test_a_step_that_fails_resets_its_checkout_so_a_retry_never_starts_on_its_edits(tmp_path):
    resets, commits = [], []
    rig = Rig(tmp_path, failing_commands=("lint",))
    checkout = tmp_path / "checkout"
    rig.run(workspace=lambda task: checkout, commit=lambda *a: commits.append(a), reset=resets.append)
    assert resets == [checkout] and commits == []


def test_a_step_that_passes_is_committed_and_not_reset(tmp_path):
    resets = []
    rig = Rig(tmp_path)
    rig.run(workspace=lambda task: tmp_path, commit=lambda *a: "abc1234", reset=resets.append)
    assert resets == []


def test_a_step_that_raises_resets_its_checkout_too(tmp_path):
    resets = []
    rig = Rig(tmp_path)
    rig.agent = lambda name: (_ for _ in ()).throw(RuntimeError("the agent broke"))
    rig.run(workspace=lambda task: tmp_path / "checkout", commit=lambda *a: None, reset=resets.append)
    assert resets == [tmp_path / "checkout"] and rig.lines()[0]["error"].startswith("RuntimeError")


def test_without_a_checkout_of_its_own_the_runners_folder_is_never_reset(tmp_path):
    resets = []
    Rig(tmp_path, failing_commands=("lint",)).run(reset=resets.append)
    assert resets == []


def approved_cards(task, body):
    task["work"]["touchesSavedData"] = True
    task["work"]["documents"] = [{"type": "cards", "round": 1, "body": body, "submittedAt": "t", "by": "claude"}]
    task["decisions"] = [{"documentType": "cards", "round": 1, "answer": "approve", "at": "2026-12-22T09:30:00Z",
                          "fingerprint": work_decisions.fingerprint(body)}]


def test_approved_cards_are_written_into_the_checkout_before_the_build_and_built_with_the_rest(tmp_path):
    ben = sample()
    card = "# kitchen-RecipeTags\n\nTags on a recipe.\n"
    approved_cards(ben["tasks"][0], f"### File: spec/cards/kitchen-RecipeTags.md\n````\n{card}````\n")
    rig = Rig(tmp_path, ben)
    rig.run()
    build = next(job for role, _, job in rig.ran if role == "build")
    assert [c.name for c in build.cards] == ["kitchen-RecipeBox.md", "kitchen-RecipeTags.md"]
    assert (tmp_path / "spec/cards/kitchen-RecipeTags.md").read_text() == card


def test_a_cards_agent_writes_the_cards_first_and_cards_needing_no_approval_go_straight_to_the_build(tmp_path):
    ben = sample()
    ben["tasks"][0]["work"]["roles"] = {"cards": "claude", "build": "qwen", "test": "gemini", "review": "claude"}
    rig = Rig(tmp_path, ben)
    rig.run()
    assert [(role, agent) for role, agent, _ in rig.ran] == [("cards", "claude")]
    assert [d["type"] for d in rig.task()["work"]["documents"]] == ["cards"]
    rig.run()
    assert [(role, agent) for role, agent, _ in rig.ran][1:] == [("build", "qwen")]
    build = rig.ran[1][2]
    assert [c.name for c in build.cards] == ["kitchen-RecipeBox.md"]
    assert (tmp_path / "spec/cards/kitchen-RecipeBox.md").read_text() == CARD_TEXT + "\n"


def test_a_cards_document_not_in_the_runners_format_fails_the_cards_step(tmp_path):
    ben = sample()
    ben["tasks"][0]["work"]["touchesSavedData"] = True
    rig = Rig(tmp_path, ben)
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"cards": "The cards, described in prose."})
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert step["role"] == "cards" and step["result"] == "failed" and "cards document gives its files" in step["note"]


def test_a_real_work_order_branch_holds_the_build_and_its_queue_entry(tmp_path):
    rig = Rig(tmp_path)
    (tmp_path / ".gitignore").write_text("spec/queue_state.json\nspec/queue-status.txt\n")   # as the repository's own
    for args in (["init", "-q", "-b", "integration"], ["config", "user.name", "Test"],
                 ["config", "user.email", "test@example.invalid"], ["add", "src", "spec", ".gitignore"],
                 ["commit", "-q", "-m", "start"]):
        subprocess.run(["git", "-C", str(tmp_path), *args], check=True, capture_output=True)
    rig.run(workspace=lambda task: work_branch.checkout_for(task, tmp_path, base="integration", setup=lambda p: None),
            commit=work_branch.commit)
    checkout = tmp_path / ".claude/worktrees/work-add-a-recipe-box"
    git = lambda *a: subprocess.run(["git", "-C", str(checkout), *a], capture_output=True, text=True).stdout.strip()
    assert git("branch", "--show-current") == "work-add-a-recipe-box"
    assert git("log", "-1", "--format=%s") == "Add a recipe box: build by qwen, round 1"
    assert git("show", "--name-only", "--format=", "HEAD").splitlines() == ["spec/queue.txt"]
    assert rig.lines()[0]["commit"] == git("rev-parse", "--short", "HEAD")


OWNED_CARD = "# kitchen-RecipeBox\n\n**File:** `src/kitchen/RecipeBox.tsx`\n**Tests:** `tests/kitchen-RecipeBox.test.tsx`\n"
OTHER_TEST_FAILS = {
    "unit": " FAIL  tests/planner-bulk.test.ts > planner bulk > prompt\n      Tests  1 failed | 2416 passed (2417)",
    "browser": "  1) e2e/exercise.spec.ts:243:1 › the Exercise planner passes the accessibility scan\n  1 failed",
    "own": " FAIL  tests/kitchen-RecipeBox.test.tsx > recipe box > adds a recipe\n      Tests  1 failed",
}


def other_test_rig(tmp_path, output):
    ben = sample()
    ben["tasks"][0]["work"]["roles"] = {"cards": "claude", "build": "qwen"}
    doc = f"### File: spec/cards/kitchen-RecipeBox.md\n````\n{OWNED_CARD}\n````\n"
    ben["tasks"][0]["work"]["documents"] = [{"type": "cards", "round": 1, "body": doc, "submittedAt": "t", "by": "claude"}]
    rig = Rig(tmp_path, ben)
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"cards": doc, "build": output}, failing=("build",))
    return rig


def test_a_build_that_fails_only_another_cards_unit_test_goes_back_to_the_cards_author_naming_it(tmp_path):
    rig = other_test_rig(tmp_path, OTHER_TEST_FAILS["unit"])
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert step["result"] == "failed" and step["note"].startswith(work_order.BACK_TO_CARDS)
    assert "tests/planner-bulk.test.ts" in step["note"] and "no card in this work order" in step["note"]
    assert work_order.next_step(rig.task()) == "cards"


def test_a_build_that_breaks_a_browser_test_no_card_owns_goes_back_to_the_cards_author(tmp_path):
    rig = other_test_rig(tmp_path, OTHER_TEST_FAILS["browser"])
    rig.run()
    step = rig.task()["work"]["steps"][-1]
    assert step["note"].startswith(work_order.BACK_TO_CARDS) and "e2e/exercise.spec.ts" in step["note"]
    assert work_order.next_step(rig.task()) == "cards"


def test_a_build_that_fails_its_own_cards_test_stays_with_the_builder(tmp_path):
    rig = other_test_rig(tmp_path, OTHER_TEST_FAILS["own"])
    rig.run()
    assert not rig.task()["work"]["steps"][-1].get("note", "").startswith(work_order.BACK_TO_CARDS)
    assert work_order.next_step(rig.task()) == "build"


def test_the_browser_tests_wait_for_port_4175_to_free_before_they_run(tmp_path, monkeypatch):
    answers, slept = [False, False, True], []
    monkeypatch.setattr(browser_port, "port_free", lambda port: answers.pop(0) if answers else True)
    monkeypatch.setattr(browser_port.time, "sleep", slept.append)
    rig = Rig(tmp_path)
    rig.run()
    assert len(slept) == 2 and ["npm", "run", "e2e"] in [cmd for cmd, _ in rig.commands]
    assert rig.task()["work"]["steps"][-1]["result"] == "passed"


def test_a_build_whose_browser_tests_never_get_the_port_is_not_counted_as_a_try(tmp_path, monkeypatch):
    monkeypatch.setattr(browser_port, "port_free", lambda port: False)
    monkeypatch.setattr(browser_port.time, "sleep", lambda s: None)
    rig = Rig(tmp_path)
    rig.run()
    assert ["npm", "run", "e2e"] not in [cmd for cmd, _ in rig.commands]
    assert [s["role"] for s in rig.task()["work"].get("steps", [])].count("build") == 0
    assert "port 4175" in rig.lines()[-1]["note"] and rig.lines()[-1]["result"] == "waited"
    assert work_order.next_step(rig.task()) == "build"


def test_a_failed_build_keeps_the_cards_that_built_before_its_checkout_is_reset(tmp_path):
    order, rig = [], Rig(tmp_path, failing_roles=("build",))
    rig.run(workspace=lambda task: tmp_path, commit=lambda *a: None, reset=lambda c: order.append("reset"),
            keep=lambda c, title, line: order.append(("keep", title, line["passed"])))
    assert order == [("keep", TITLE, False), "reset"]


def test_a_bare_tester_reply_fails_the_test_step(tmp_path):
    """"Build queue: the test step checks the build, not only that the tester replied": a walkthrough that does not
    say it checked every card it was given fails, and no walkthrough is sent."""
    rig = Rig(tmp_path, with_tasks(task_like(TITLE, [passed_step("build", "qwen")], id=sample()["tasks"][0]["id"])))
    bare = WALKTHROUGH.replace(CHECKED, "")
    rig.agent = lambda name: FakeAgent(name, rig.ran, {"test": bare})
    rig.run()
    work = rig.task()["work"]
    assert work["steps"][-1]["result"] == "failed" and "every card it was given" in work["steps"][-1]["note"]
    assert work["documents"] == [] and "Cards checked:" in rig.ran[-1][2].prompt


def test_a_walkthrough_that_names_every_card_checked_passes(tmp_path):
    rig = Rig(tmp_path, with_tasks(task_like(TITLE, [passed_step("build", "qwen")], id=sample()["tasks"][0]["id"])))
    rig.run()
    assert rig.task()["work"]["steps"][-1]["result"] == "passed"


# Taking one task out of the queue ("App Builder: take one task out of the build queue without stopping the rest")

def put_out(task, at="2026-12-22T09:00:00.000Z", out=True):
    return {**task, "work": {**task["work"], "queue": {"out": out, "at": at}}}


def test_a_task_taken_out_of_the_queue_is_left_alone_and_named_while_the_rest_go_on(tmp_path):
    rig = Rig(tmp_path, ben=with_tasks(put_out(task_like("Held one")), task_like("Next one")))
    summary = {}
    lines = rig.run(summary=summary)
    assert "Next one" in [line["task"] for line in lines] and "Held one" not in [line["task"] for line in lines]
    assert "taken out of the queue: Held one" in work_runner.pass_line("T", summary, lines)


def test_one_taken_out_or_ticked_while_the_pass_is_on_another_task_gets_no_step(tmp_path):
    for change in (put_out, lambda t: {**t, "done": True}):
        folder = tmp_path / change.__name__.strip("<>")
        folder.mkdir()
        rig = Rig(folder, ben=with_tasks(task_like("First"), task_like("Second")))

        def write(calls, planner, own_copy, rig=rig, change=change):
            type(rig).write(rig, calls, planner, own_copy)
            ben = json.loads(planner.read_text())
            ben["tasks"] = [{**change(t), "updatedAt": "2026-12-23T00:00:00.000Z"} if t["title"] == "Second" else t for t in ben["tasks"]]
            planner.write_text(json.dumps(ben))
        rig.write = write
        titles = [line["task"] for line in rig.run()]
        assert "First" in titles and "Second" not in titles


def test_the_latest_press_wins_over_a_step_saved_later_without_it():
    ben, step = put_out(task_like("A")), {**task_like("A"), "updatedAt": "2030-01-01T00:00:00.000Z"}
    merged = work_merge.merge_tasks({"tasks": [ben]}, [{"tasks": [step]}])[0]
    assert merged["updatedAt"] == step["updatedAt"] and work_order.out_of_queue(merged)
    back = put_out(task_like("A"), at="2026-12-22T10:00:00.000Z", out=False)
    assert not work_order.out_of_queue(work_merge.merge_tasks({"tasks": [back]}, [{"tasks": [{**ben, "updatedAt": "2030"}]}])[0])
