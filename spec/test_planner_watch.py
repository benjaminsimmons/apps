"""Tests for the Planner watcher: it costs nothing while Ben's file is unchanged, and wakes Claude once, through the
agents contract, only when the file holds a decision not acted on before. Every Claude run is faked: no `claude`
process starts, and no real Planner file is read. Run: python3 -m pytest spec"""

import copy, json, os, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import planner_decisions, planner_watch, work_merge, work_order, work_runner
from agents import claude, contract

FIXTURE = pathlib.Path(__file__).resolve().parent / "fixtures" / "planner-sample.json"
TITLE = "Add a recipe box"
REVIEW = "Built and checked."
EARLY, LATE = "2026-12-22T09:00:00Z", "2026-12-22T10:00:00Z"


def decision(answer, type_="plan", round_=1, at=EARLY, body=REVIEW, comments=None):
    d = {"documentType": type_, "round": round_, "answer": answer, "fingerprint": work_order.fingerprint(body), "at": at}
    return {**d, "comments": comments} if comments else d


def doc(type_="plan", round_=1, body=REVIEW):
    return {"type": type_, "round": round_, "body": body, "submittedAt": "2026-12-22T08:00:00Z", "by": "claude"}


def sample(*decisions, documents=None):
    ben = json.loads(FIXTURE.read_text())
    ben["tasks"][0]["work"]["documents"] = [doc()] if documents is None else documents
    if decisions:
        ben["tasks"][0]["decisions"] = list(decisions)
    return ben


def tasks_of(ben):
    return work_merge.merge_tasks(ben, [])


class Killed(BaseException):
    """What a run killed part way looks like to the watcher: it never returns, and no `except Exception` sees it."""


class Rig:
    """Ben's file, the state file and the log in tmp_path, with a fake Claude that records every job."""

    def __init__(self, tmp_path, ben, passing=True, raises=None):
        self.planner, self.state, self.log = tmp_path / "planner.json", tmp_path / "state" / "watch.json", tmp_path / "log.jsonl"
        self.jobs, self.names, self.passing, self.raises, self.tick = [], [], passing, raises, 0
        self.write(ben)

    def write(self, ben, mtime=None):
        self.planner.write_text(json.dumps(ben))
        self.tick += 10
        ns = (mtime or self.tick) * 10**9
        os.utime(self.planner, ns=(ns, ns))   # a new mtime every write, as Drive gives, unless one is given

    def get_agent(self, name):
        self.names.append(name)
        return self

    def run(self, job):
        self.jobs.append(job)
        if self.raises:
            raise self.raises
        return contract.result("claude", job, "Done.", [contract.check("claude replied", self.passing)], 1.0,
                               {"claudeTokens": 42})

    def poll(self, **more):
        return planner_watch.poll(self.planner, self.state, self.log, get_agent=self.get_agent, **more)

    def lines(self):
        return [json.loads(l) for l in self.log.read_text().splitlines()] if self.log.exists() else []

    def handled(self):
        return list(json.loads(self.state.read_text())["handled"].values())

    def change(self, *decisions):
        ben = sample(*decisions)
        ben["tasks"][1]["notes"] = f"Changed {self.tick}."
        self.write(ben)


# What costs nothing

def test_an_unchanged_file_starts_no_claude_run_and_is_not_even_read_across_several_polls(tmp_path, monkeypatch):
    rig = Rig(tmp_path, sample(decision("send back")))
    rig.poll()
    assert len(rig.jobs) == 1
    monkeypatch.setattr(planner_watch, "read_bytes", lambda path: pytest.fail("an unchanged file was read"))
    for _ in range(4):
        assert rig.poll()["outcome"] == "unchanged"
    assert len(rig.jobs) == 1 and len(rig.lines()) == 1


def test_a_file_whose_size_changed_is_read_even_with_the_same_mtime(tmp_path):
    rig = Rig(tmp_path, sample())
    rig.poll()
    rig.write(sample(decision("send back")), mtime=10)
    assert rig.poll()["outcome"] == "ran" and len(rig.jobs) == 1


def test_a_file_touched_with_the_same_content_starts_none(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")))
    rig.poll()
    rig.write(sample(decision("send back")))
    assert rig.poll()["outcome"] == "same content" and len(rig.jobs) == 1
    assert rig.poll()["outcome"] == "unchanged"


def test_a_changed_file_with_no_decisions_starts_none(tmp_path):
    rig = Rig(tmp_path, sample())
    assert rig.poll()["outcome"] == "nothing new"
    rig.change()
    assert rig.poll()["outcome"] == "nothing new" and rig.jobs == [] and rig.lines() == []


def test_a_changed_file_with_only_handled_decisions_starts_none(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")))
    rig.poll()
    rig.change(decision("send back"))
    assert rig.poll()["outcome"] == "nothing new" and len(rig.jobs) == 1


# Waking Claude

def test_one_new_decision_starts_exactly_one_claude_run_and_logs_it(tmp_path):
    rig = Rig(tmp_path, sample())
    rig.poll()
    rig.write(sample(decision("send back", comments=[{"line": 3, "text": "A box.", "comment": "Say which page."}])))
    assert rig.poll()["outcome"] == "ran" and rig.names == ["claude"] and len(rig.jobs) == 1
    job = rig.jobs[0]
    assert job.task == TITLE and job.role == "fix" and job.round == 1
    assert all(s in job.prompt for s in (TITLE, "plan", "round 1", "send back", "Say which page.", "A box."))
    [line] = rig.lines()
    key = planner_decisions.key(sample()["tasks"][0], decision("send back"))
    assert line["agent"] == "claude" and line["passed"] is True and line["tokens"] == 42
    assert line["decisions"] == [key] and line["woken by"] == "planner_watch" and line["time"].endswith("Z")


def two_tasks(first_at, second_at):
    ben = sample(decision("approve", at=first_at))
    other = copy.deepcopy(ben["tasks"][0])
    other.update(id="task-two", title="Add a shopping list", decisions=[decision("drop", type_="design", round_=2, at=second_at)])
    other["work"]["documents"] = [doc("design", 2)]
    ben["tasks"].append(other)
    return ben


def test_two_new_decisions_in_one_change_start_one_run_naming_both_with_the_first_tasks_exact_title(tmp_path):
    rig = Rig(tmp_path, two_tasks(LATE, EARLY))
    rig.poll()
    [job] = rig.jobs
    assert job.task == "Add a shopping list" and job.round == 2 and job.role == "review"
    assert job.prompt.index("Add a shopping list") < job.prompt.index(TITLE)
    assert "next step" in job.prompt and "stop" in job.prompt and len(rig.lines()[0]["decisions"]) == 2


def test_decisions_are_named_in_the_order_ben_pressed_them():
    ben = sample(decision("approve", at=LATE), decision("send back", type_="design", at=EARLY), documents=[doc(), doc("design")])
    assert [d["answer"] for _, _, d in planner_decisions.to_act_on(tasks_of(ben))] == ["send back", "approve"]


def test_paused_starts_none_and_unpausing_wakes_claude(tmp_path):
    ben = sample(decision("send back"))
    ben["settings"]["agents"]["paused"] = True
    rig = Rig(tmp_path, ben)
    assert rig.poll()["outcome"] == "paused" and rig.jobs == []
    ben["settings"]["agents"]["paused"] = False
    rig.write(ben)
    assert rig.poll()["outcome"] == "ran" and len(rig.jobs) == 1


def test_the_default_get_agent_is_the_claude_adapter_through_the_contract(tmp_path, monkeypatch):
    calls = []
    monkeypatch.setattr(claude, "claude_bin", lambda: "/fake/claude")
    monkeypatch.setattr(claude, "call", lambda args, cwd: calls.append(args) or (0, json.dumps({"result": "Fixed."}), ""))
    planner = tmp_path / "planner.json"
    planner.write_text(json.dumps(sample(decision("send back"))))
    planner_watch.poll(planner, tmp_path / "state.json", tmp_path / "log.jsonl", folder=tmp_path)
    assert len(calls) == 1 and calls[0][:2] == ["/fake/claude", "-p"] and TITLE in calls[0][2]
    assert calls[0][calls[0].index("--permission-mode") + 1] == "acceptEdits"   # the woken run may edit files


# The copies beside Ben's file: the runner writes the documents into planner-claude.json

def with_copy(tmp_path, approval_body):
    ben = sample(decision("approve", body=approval_body), documents=[])
    mine = copy.deepcopy(sample())
    mine["tasks"] = [{**mine["tasks"][0], "updatedAt": "2026-12-22T08:30:00.000Z"}]
    (tmp_path / "planner-claude.json").write_text(json.dumps(mine))
    return Rig(tmp_path, ben)


def test_an_approval_of_a_document_only_in_the_runners_copy_wakes_claude(tmp_path):
    rig = with_copy(tmp_path, REVIEW)
    assert rig.poll()["outcome"] == "ran" and "next step" in rig.jobs[0].prompt


def test_an_approval_of_text_the_runners_copy_has_since_changed_is_not_acted_on(tmp_path):
    rig = with_copy(tmp_path, "Some older text.")
    assert rig.poll()["outcome"] == "nothing new" and rig.jobs == []


# Never waking Claude over and over for one decision

def test_a_run_that_returned_failed_is_logged_and_not_rerun_until_ben_presses_again(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")), passing=False)
    rig.poll()
    assert rig.lines()[0]["passed"] is False
    rig.change(decision("send back"))
    assert rig.poll()["outcome"] == "nothing new" and len(rig.jobs) == 1
    assert rig.handled()[0]["status"] == "failed"
    rig.write(sample(decision("send back", at=LATE)))
    assert rig.poll()["outcome"] == "ran" and len(rig.jobs) == 2


def test_an_adapter_that_raises_is_logged_as_failed_and_not_rerun(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")), raises=AttributeError("'list' object has no attribute 'get'"))
    assert rig.poll()["outcome"] == "ran"
    [line] = rig.lines()
    assert line["passed"] is False and "AttributeError" in line["error"]
    rig.change(decision("send back"))
    assert rig.poll()["outcome"] == "nothing new" and len(rig.jobs) == 1


def test_a_log_folder_that_does_not_exist_is_made_and_the_run_is_not_repeated(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")))
    rig.log = tmp_path / "no" / "such" / "folder" / "log.jsonl"
    rig.poll()
    assert len(rig.lines()) == 1
    rig.change(decision("send back"))
    rig.poll()
    assert len(rig.jobs) == 1


def test_the_keys_are_marked_started_before_the_run(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")))
    seen = []
    rig.raises = None
    real_run = rig.run
    rig.run = lambda job: seen.append(rig.handled()) or real_run(job)
    rig.poll()
    assert seen[0][0]["status"] == "started" and seen[0][0]["attempts"] == 1
    assert rig.handled()[0]["status"] == "passed"


def test_a_killed_run_is_retried_once_and_then_given_up(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")), raises=Killed())
    for _ in range(2):
        with pytest.raises(Killed):
            rig.poll()
    assert len(rig.jobs) == 2 and rig.handled()[0] == {**rig.handled()[0], "status": "started", "attempts": 2}
    assert rig.poll()["outcome"] == "gave up" and len(rig.jobs) == 2
    [line] = rig.lines()
    assert line["passed"] is False and "gave up" in line["error"] and rig.handled()[0]["status"] == "failed"
    for _ in range(2):
        rig.change(decision("send back"))
        assert rig.poll()["outcome"] == "nothing new"
    assert len(rig.jobs) == 2


def test_a_killed_run_that_then_succeeds_is_not_run_a_third_time(tmp_path):
    rig = Rig(tmp_path, sample(decision("send back")), raises=Killed())
    with pytest.raises(Killed):
        rig.poll()
    rig.raises = None
    assert rig.poll()["outcome"] == "ran" and rig.handled()[0]["status"] == "passed"
    assert rig.poll()["outcome"] == "unchanged" and len(rig.jobs) == 2


# Which decisions need acting on (the same rules as the runner's work_order)

def test_only_the_latest_decision_on_a_round_counts():
    ben = sample(decision("send back"), decision("approve", at=LATE))
    assert [d["answer"] for _, _, d in planner_decisions.to_act_on(tasks_of(ben))] == ["approve"]


def test_a_decision_on_a_document_that_is_nowhere_is_not_acted_on():
    assert planner_decisions.to_act_on(tasks_of(sample(decision("send back"), documents=[]))) == []


def test_an_approval_of_text_that_has_since_changed_is_not_acted_on():
    assert planner_decisions.to_act_on(tasks_of(sample(decision("approve", body="Some older text.")))) == []


def test_a_dropped_task_is_acted_on_only_for_the_drop_even_when_the_drop_is_not_the_latest_on_its_round():
    ben = sample(decision("drop"), decision("send back", at=LATE), decision("approve", type_="design", at=LATE),
                 documents=[doc(), doc("design")])
    found = planner_decisions.to_act_on(tasks_of(ben))
    assert work_order.stage(tasks_of(ben)[0]) == "dropped" and [d["answer"] for _, _, d in found] == ["drop"]


def test_deleted_and_done_tasks_are_left_alone():
    ben = sample(decision("send back"))
    ben["tasks"][0]["done"] = True
    assert planner_decisions.to_act_on(tasks_of(ben)) == []
    ben["tasks"][0].update(done=False, deleted=True)
    assert planner_decisions.to_act_on(tasks_of(ben)) == []


def test_the_key_holds_the_fingerprint_so_approving_new_text_is_a_new_decision():
    task = sample()["tasks"][0]
    assert planner_decisions.key(task, decision("approve")) != planner_decisions.key(task, decision("approve", body="New."))


def test_what_to_do_for_each_answer():
    do = planner_decisions.what_to_do
    assert "fix" in do(decision("send back")) and "round 2" in do(decision("send back"))
    assert "next step" in do(decision("approve"))
    assert "stop" in do(decision("drop"))


@pytest.mark.parametrize("type_", ["cards", "build review"])
@pytest.mark.parametrize("answer", ["approve", "send back"])
def test_answers_the_runner_acts_on_never_wake_claude_here(tmp_path, type_, answer):
    """"Build queue: a build Ben sends back is fixed, checked and returned to him without getting stuck"."""
    rig = Rig(tmp_path, sample(decision(answer, type_=type_), documents=[doc(type_)]))
    assert rig.poll()["outcome"] == "nothing new" and rig.jobs == [] and rig.lines() == []


# The state file, the lock and the command line

def test_the_default_state_file_is_outside_the_repository_and_the_log_is_the_runners():
    assert work_runner.ROOT not in planner_watch.STATE.parents
    assert planner_watch.STATE == pathlib.Path.home() / "Library/Application Support/apps-runner/watch-state.json"
    assert planner_watch.LOG == work_runner.LOG


def test_a_second_watcher_cannot_take_the_lock(tmp_path):
    state = tmp_path / "s" / "watch.json"
    with planner_watch.hold_lock(state):
        with pytest.raises(planner_watch.AlreadyWatching, match="another Planner watcher"):
            with planner_watch.hold_lock(state):
                pass
    with planner_watch.hold_lock(state):
        pass


def test_a_second_watcher_exits_with_a_clear_message(tmp_path, monkeypatch, capsys):
    monkeypatch.setattr(planner_watch, "poll", lambda *a, **k: pytest.fail("a second watcher polled"))
    state = tmp_path / "s.json"
    with planner_watch.hold_lock(state):
        assert planner_watch.main(["--once", "--planner", str(tmp_path / "p.json"), "--state", str(state)]) == 1
    assert "another Planner watcher" in capsys.readouterr().err


def test_the_cli_polls_once_with_the_paths_it_is_given(tmp_path, monkeypatch):
    polls = []
    monkeypatch.setattr(planner_watch, "poll", lambda *a, **k: polls.append((a, k)) or {"outcome": "unchanged"})
    argv = ["--once", "--planner", str(tmp_path / "p.json"), "--state", str(tmp_path / "s.json"),
            "--log", str(tmp_path / "l.jsonl"), "--every", "30", "--folder", str(tmp_path / "apps")]
    assert planner_watch.main(argv) == 0
    assert polls == [((tmp_path / "p.json", tmp_path / "s.json", tmp_path / "l.jsonl"), {"folder": tmp_path / "apps"})]


def test_once_raises_a_failed_poll_but_the_loop_reports_it_and_goes_on(tmp_path, monkeypatch, capsys):
    def broken(*a, **k):
        raise ValueError("the file is not JSON")
    monkeypatch.setattr(planner_watch, "poll", broken)
    argv = ["--planner", str(tmp_path / "p.json"), "--state", str(tmp_path / "s.json")]
    with pytest.raises(ValueError):
        planner_watch.main(["--once", *argv])

    class Stop(Exception):
        pass
    monkeypatch.setattr(planner_watch.time, "sleep", lambda seconds: (_ for _ in ()).throw(Stop()))
    with pytest.raises(Stop):
        planner_watch.main(argv)
    assert "poll failed: the file is not JSON" in capsys.readouterr().err


def test_a_poll_line_says_when_what_it_found_and_what_it_ran():
    assert planner_watch.poll_line("T", {"outcome": "unchanged", "decisions": []}) == \
        "T planner_watch: file unchanged, nothing to run"
    assert planner_watch.poll_line("T", {"outcome": "nothing new", "decisions": []}) == \
        "T planner_watch: 0 decisions to act on, nothing to run"
    assert planner_watch.poll_line("T", {"outcome": "ran", "decisions": ["a", "b"], "passed": True}) == \
        "T planner_watch: 2 decisions to act on, ran Claude (passed)"


def test_the_loop_prints_one_flushed_line_for_every_poll_unchanged_ones_too(tmp_path, monkeypatch):
    printed, polls = [], []
    monkeypatch.setattr(planner_watch, "poll", lambda *a, **k: polls.append(1) or {"outcome": "unchanged", "decisions": []})
    monkeypatch.setattr(planner_watch.contract, "now", lambda: "T")
    monkeypatch.setattr("builtins.print", lambda *a, **k: printed.append((" ".join(map(str, a)), k.get("flush"))))

    class Stop(Exception):
        pass
    sleeps = []
    monkeypatch.setattr(planner_watch.time, "sleep", lambda s: None if sleeps.append(s) or len(sleeps) < 2 else (_ for _ in ()).throw(Stop()))
    with pytest.raises(Stop):
        planner_watch.main(["--planner", str(tmp_path / "p.json"), "--state", str(tmp_path / "s.json")])
    assert printed == [("T planner_watch: file unchanged, nothing to run", True)] * 2


def test_a_sent_back_fix_runs_in_the_work_orders_own_checkout(tmp_path):
    """"Build queue: the watcher runs a sent-back fix in the work order's checkout", not in the runner's folder."""
    import work_branch
    found = planner_decisions.to_act_on(tasks_of(sample(decision("send back", comments=[{"line": 0, "text": "", "comment": "Change it."}]))))
    checkout = tmp_path / ".claude" / "worktrees" / work_branch.branch_for(found[0][1])
    assert planner_decisions.job_for(found, tmp_path).folder == tmp_path   # no checkout yet: the repository
    checkout.mkdir(parents=True)
    assert planner_decisions.job_for(found, tmp_path).folder == checkout
    review = planner_decisions.to_act_on(tasks_of(sample(decision("approve"))))
    assert planner_decisions.job_for(review, tmp_path).folder == tmp_path


def test_the_watcher_keeps_only_recent_decisions(tmp_path):
    """"Build queue: tidy-up from the AI development run": a handled decision no longer in Ben's file and older than
    the keeping time is dropped; one still in his file is kept however old, so it is never acted on twice."""
    rig = Rig(tmp_path, sample(decision("approve")))
    rig.poll()
    standing = planner_decisions.key(sample()["tasks"][0], decision("approve"))
    old, recent = "2026-01-01T00:00:00Z", contract.now()
    state = json.loads(rig.state.read_text())
    state["handled"][standing]["at"] = old
    state["handled"]["gone-old|plan|1|approve||"] = {"status": "passed", "attempts": 1, "at": old}
    state["handled"]["gone-recent|plan|1|approve||"] = {"status": "passed", "attempts": 1, "at": recent}
    rig.state.write_text(json.dumps(state))
    rig.change(decision("approve"))
    assert rig.poll()["outcome"] == "nothing new" and len(rig.jobs) == 1
    kept = json.loads(rig.state.read_text())["handled"]
    assert set(kept) == {standing, "gone-recent|plan|1|approve||"}
