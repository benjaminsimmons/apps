"""Tests for the cloud runner: a Claude cloud session reads a task's work order from a GitHub issue, runs its next
step (Claude in Qwen's place, a different model testing) and reports back as one issue comment per step. Every model,
command and gh call is faked: no gh, no claude, no Gemini, no network, and nothing is written to Drive.
Run: python3 -m pytest spec"""

import builtins, copy, io, json, pathlib, sys, tempfile

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import agents
import cloud_issue, cloud_runner, work_order, work_prompts, work_runner
from agents import claude, claude_cloud, contract

pytestmark = pytest.mark.usefixtures("a_build_changes_a_file")
FIXTURE = pathlib.Path(__file__).resolve().parent / "fixtures" / "github-issue-work-order.json"
TITLE, OWNER = "Add a shopping list", "sample-owner"
WALKTHROUGH = "## What to open\nThe menu page.\n## What to do\nPress Add item.\n## What you should see\nThe list."


def sample():
    return json.loads(FIXTURE.read_text())


def block(task=TITLE, work=None, **more):
    data = {"task": task, "work": work if work is not None else {"steps": []}, **more}
    return "```json\n" + json.dumps(data) + "\n```"


def comment(body, login=OWNER, association="OWNER"):
    return {"author": {"login": login}, "authorAssociation": association, "body": body,
            "createdAt": "2026-12-22T09:00:00Z"}


def passed(role, agent):
    return {"role": role, "agent": agent, "attempts": 1, "minutes": 1, "result": "passed", "at": "2026-12-22T08:00:00Z"}


REVIEW = "## Summary\nBuilt and checked.\n## Recommendation\nApprove: it works.\n## Check before you answer\nNone.\n## What was built\n- The box.\n## Details\nNone."
AGAIN = "## What you asked for\n- Done: the list is sortable.\n## What changed\nThe list is sortable.\n" + REVIEW


class FakeAgent:
    def __init__(self, name, ran, failing=()):
        self.name, self.ran, self.failing = name, ran, failing

    def run(self, job):
        self.ran.append((job.role, self.name, job))
        output = {"test": WALKTHROUGH, "review": AGAIN if job.round > 1 else REVIEW}.get(job.role, f"{self.name} did the {job.role}.")
        cost = {"claudeTokens": 10} if self.name == "claude-cloud" else {"geminiTokens": 5}
        ok = job.role not in self.failing
        return contract.result(self.name, job, output, [contract.check(f"{self.name} {job.role}", ok)], 0.5, cost)


class Rig:
    """The issue in memory: reading gives it, posting appends a comment by the owner, as gh would."""

    def __init__(self, issue=None, failing=()):
        self.issue, self.posted, self.ran, self.commands, self.failing = issue or sample(), [], [], [], failing
        self.folder = pathlib.Path(tempfile.mkdtemp())   # the checkout the steps run in: never the real one

    def read(self):
        return copy.deepcopy(self.issue)

    def post(self, body):
        self.posted.append(body)
        self.issue["comments"].append(comment(body))

    def agent(self, name):
        return FakeAgent(name, self.ran, self.failing)

    def command(self, cmd, cwd):
        self.commands.append(cmd)
        return 0, "ok"

    def passes(self, once=False, trusted=frozenset()):
        return cloud_runner.run_passes(self.read, self.post, once, trusted, OWNER, get_agent=self.agent,
                                       run_command=self.command, folder=self.folder)

    def latest(self):
        return cloud_issue.work_order(self.issue, owner=OWNER)


@pytest.fixture(autouse=True)
def no_real_calls(monkeypatch):
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    monkeypatch.setattr(cloud_runner, "call", lambda args: pytest.fail(f"a process ran: {args}"))
    monkeypatch.setattr(claude, "call", lambda args, cwd: pytest.fail("Claude was called"))
    monkeypatch.setattr(work_runner, "planner_edit", lambda *a, **k: pytest.fail("Planner was written"))
    monkeypatch.setattr(work_runner, "run_node", lambda *a, **k: pytest.fail("planner_edit.ts ran"))


# Reading the issue

def test_the_body_alone_gives_the_work_order_with_its_notes_cards_and_decisions():
    issue = sample()
    issue["comments"] = []
    order = cloud_issue.work_order(issue, owner=OWNER)
    assert order["task"] == TITLE and order["work"]["steps"] == [] and order["source"] == "the body"
    assert order["specCards"] == "kitchen-ShoppingList" and order["decisions"] == [] and "menu" in order["notes"]
    assert order["problems"] == []


def test_the_latest_comment_wins_over_the_body_and_earlier_comments():
    order = cloud_issue.work_order(sample(), owner=OWNER)
    assert order["source"] == "comment 1" and order["work"]["steps"][0]["agent"] == "qwen"
    issue = sample()
    issue["comments"].append(comment("Later.\n\n" + block(work={"steps": [], "checks": ["later"]})))
    assert cloud_issue.work_order(issue, owner=OWNER)["work"]["checks"] == ["later"]


def test_a_malformed_block_is_reported_and_the_last_good_one_is_kept():
    issue = sample()
    issue["comments"] += [comment("```json\n{not json\n```"), comment("```json\n{\"task\": \"" + TITLE + "\"}\n```"),
                          comment(block(work=["not", "an", "object"])), comment(block(specCards=["a list"]))]
    order = cloud_issue.work_order(issue, owner=OWNER)
    assert order["source"] == "comment 1"
    assert [p.split(":")[0] for p in order["problems"]] == [f"comment {n}, block 1" for n in (2, 3, 4, 5)]
    assert "not valid JSON" in order["problems"][0] and "work" in order["problems"][1]
    assert "specCards" in order["problems"][3]


def test_a_block_for_another_task_is_reported_and_ignored():
    issue = sample()
    issue["comments"].append(comment(block(task="Some other task")))
    order = cloud_issue.work_order(issue, owner=OWNER)
    assert order["source"] == "comment 1" and "another task" in order["problems"][0]


def test_other_fences_and_plain_comments_are_not_work_orders():
    issue = sample()
    issue["comments"] += [comment("Looks good to me."), comment("```python\nprint('hi')\n```")]
    order = cloud_issue.work_order(issue, owner=OWNER)
    assert order["source"] == "comment 1" and order["problems"] == []


def test_a_body_typed_in_the_web_editor_with_crlf_line_endings_is_read():
    body = "Typed on github.com.\r\n\r\n" + block(work={"steps": []}).replace("\n", "\r\n") + "\r\n"
    order = cloud_issue.work_order({"author": {"login": OWNER}, "body": body, "comments": []}, owner=OWNER)
    assert order["task"] == TITLE and order["problems"] == []


def test_no_good_block_anywhere_gives_no_work_order():
    order = cloud_issue.work_order({"author": {"login": OWNER}, "body": "```json\n[]\n```", "comments": []}, owner=OWNER)
    assert order["task"] is None and order["work"] is None and len(order["problems"]) == 1


def test_by_default_only_the_owner_members_and_collaborators_count():
    issue = sample()
    issue["comments"] += [comment(block(work={"steps": [], "checks": [n]}), n, a)
                          for n, a in (("a-member", "MEMBER"), ("a-stranger", "NONE"), ("a-contributor", "CONTRIBUTOR"))]
    order = cloud_issue.work_order(issue, owner=OWNER)
    assert order["work"]["checks"] == ["a-member"]
    assert [p.split(":")[0] for p in order["problems"]] == ["comment 3", "comment 4"] and "a-stranger" in order["problems"][0]
    assert cloud_issue.work_order(issue, {"a-stranger"}, OWNER)["work"]["checks"] == ["a-stranger"]


def test_the_body_counts_only_when_its_author_is_the_repository_owner_or_trusted():
    issue = sample()
    issue["comments"] = []
    assert cloud_issue.work_order(issue)["work"] is None and "sample-owner" in cloud_issue.work_order(issue)["problems"][0]
    assert cloud_issue.work_order(issue, owner="someone-else")["work"] is None
    assert cloud_issue.work_order(issue, {OWNER})["task"] == TITLE


def test_a_comment_is_one_short_line_then_the_block_and_parses_back_with_what_it_carries():
    work = cloud_issue.work_order(sample(), owner=OWNER)["work"]
    more = {"specCards": "kitchen-ShoppingList", "decisions": [{"answer": "approve"}]}
    body = cloud_issue.comment_body(TITLE, work, "build by claude-cloud: passed.\nSecond line.", more)
    assert body.splitlines()[0] == "build by claude-cloud: passed. Second line."
    back = cloud_issue.work_order({"body": "", "comments": [comment(body)]})
    assert back["task"] == TITLE and back["work"] == work and back["decisions"] == more["decisions"]


# Who does each role in the cloud

def test_qwen_and_claude_roles_go_to_claude_cloud():
    settings = cloud_runner.cloud_settings()
    assert settings["roles"]["build"] == ["claude-cloud"] and settings["roles"]["fix"] == ["claude-cloud"]
    assert "qwen" not in sum(settings["roles"].values(), []) and "claude" not in sum(settings["roles"].values(), [])
    task = cloud_runner.cloud_task({"task": TITLE, "work": {"roles": {"build": "qwen", "cards": "claude"}, "steps": []}})
    assert work_order.agent_for("build", task, settings) == "claude-cloud"
    assert work_order.agent_for("cards", task, settings) == "claude-cloud"


def test_the_tester_is_gemini_and_never_claude_cloud_after_a_build_by_claude_on_the_mac():
    settings = cloud_runner.cloud_settings()
    task = cloud_runner.cloud_task({"task": TITLE, "work": {"steps": [passed("build", "claude-cloud")]}})
    assert work_order.agent_for("test", task, settings) == "gemini"
    gemini_gone = {"task": TITLE, "work": {"steps": [passed("build", "claude"),
                                                     {**passed("test", "gemini"), "result": "handed off"}]}}
    assert work_order.next_step(cloud_runner.cloud_task(gemini_gone), settings, act_on_decisions=True) is None


def test_only_claude_cloud_and_gemini_with_a_key_can_run_in_the_cloud(monkeypatch):
    assert cloud_runner.can_run("claude-cloud") and not cloud_runner.can_run("qwen") and not cloud_runner.can_run("claude")
    assert not cloud_runner.can_run("gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "fake-key")
    assert cloud_runner.can_run("gemini")


def test_without_a_gemini_key_the_test_waits_and_says_so_once():
    issue = sample()
    issue["comments"].append(comment(block(work={"roles": {}, "steps": [passed("build", "claude-cloud")]})))
    rig = Rig(issue)
    first = rig.passes(once=True)
    assert [p["ran"] for p in first] == [False] and rig.ran == [] and len(rig.posted) == 1
    assert "GEMINI_API_KEY" in rig.posted[0].splitlines()[0] and "test" in rig.posted[0].splitlines()[0]
    assert rig.latest()["work"] == cloud_issue.work_order(issue, owner=OWNER)["work"]
    rig.passes()
    assert len(rig.posted) == 1


def test_the_build_job_carries_the_brief_and_the_comment_what_it_was_sent():
    rig = Rig()
    rig.passes(once=True)
    (role, name, job), = rig.ran
    assert (role, name) == ("build", "claude-cloud") and job.brief.startswith(f"# Brief: {TITLE}")
    assert job.brief.splitlines()[0] in job.prompt
    order = rig.latest()
    assert order["work"]["roles"] == {"build": "qwen"} and order["specCards"] == "kitchen-ShoppingList"


def test_a_build_that_always_fails_stops_after_its_tries_with_one_hand_off_and_then_posts_nothing():
    rig = Rig(failing=("build",))
    passes = rig.passes()
    assert [p["ran"] for p in passes] == [True, True, True, False] and len(rig.posted) == 3
    assert [s["result"] for s in rig.latest()["work"]["steps"]] == ["failed"] * work_order.MAX_ATTEMPTS + ["handed off"]
    assert len(rig.ran) == work_order.MAX_ATTEMPTS - 1 and "handed off" in rig.posted[-1].splitlines()[0]
    assert "no agent is left for the build" in rig.posted[-1].splitlines()[0]
    rig.passes()
    rig.passes(once=True)
    assert len(rig.posted) == 3 and len(rig.ran) == work_order.MAX_ATTEMPTS - 1


def test_a_send_back_in_the_block_has_the_cloud_fix_it_then_test_and_review_a_new_round(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "made-up")
    review = {"type": "build review", "round": 1, "body": "Round one.", "submittedAt": "2026-12-22T08:10:00Z",
              "by": "claude-cloud"}
    send_back = {"documentType": "build review", "round": 1, "answer": "send back", "at": "2026-12-22T08:20:00Z",
                 "fingerprint": work_order.fingerprint("Round one."),
                 "comments": [{"line": 1, "text": "Round one.", "comment": "Make the list sortable."}]}
    work = {"roles": {}, "steps": [passed("build", "claude-cloud"), passed("test", "gemini")], "checks": [],
            "cost": {}, "documents": [review]}
    issue = sample()
    issue["comments"].append(comment(block(work=work, specCards="kitchen-ShoppingList", decisions=[send_back])))
    rig = Rig(issue)
    rig.passes()
    assert [(r, n, j.round) for r, n, j in rig.ran] == [("fix", "claude-cloud", 1), ("test", "gemini", 2), ("review", "claude-cloud", 2)]
    assert "Make the list sortable." in rig.ran[0][2].prompt
    order = rig.latest()
    assert order["decisions"] == [send_back]
    assert [d["round"] for d in order["work"]["documents"] if d["type"] == "build review"] == [1, 2]
    assert work_order.stage(cloud_runner.cloud_task(order)) == "waiting for Ben"


def test_an_issue_with_no_good_work_order_runs_nothing_and_says_so_once():
    rig = Rig({"title": "x", "author": {"login": OWNER}, "body": "no block here", "comments": []})
    assert [p["ran"] for p in rig.passes()] == [False]
    rig.passes()
    assert len(rig.posted) == 1 and "no work order" in rig.posted[0].lower() and rig.ran == []


# The claude-cloud adapter

def test_claude_cloud_is_registered_by_the_agents_package_and_counts_claude_tokens(monkeypatch, tmp_path):
    seen = []
    monkeypatch.setattr(claude, "claude_bin", lambda: "/fake/claude")
    monkeypatch.setattr(claude, "call", lambda args, cwd: seen.append((args, cwd)) or (0, json.dumps(
        {"type": "result", "result": "Built.", "is_error": False, "usage": {"input_tokens": 30, "output_tokens": 12}}), ""))
    result = agents.get("claude-cloud").run(contract.Job(task=TITLE, role="build", prompt="Build it.", folder=tmp_path))
    assert "claude-cloud" in agents.names() and agents.get("claude-cloud").name == claude_cloud.NAME == "claude-cloud"
    assert len(seen) == 1 and seen[0][0][:3] == ["/fake/claude", "-p", "Build it."] and seen[0][1] == tmp_path
    assert seen[0][0][seen[0][0].index("--permission-mode") + 1] == "acceptEdits"
    assert result.passed and result.log["agent"] == "claude-cloud" and result.cost["claudeTokens"] == 42


# gh and the command line

def test_the_issue_and_owner_are_read_and_comments_posted_with_gh(monkeypatch):
    seen = []

    def call(args):
        seen.append(args)
        if args[2] == "comment":
            seen.append(pathlib.Path(args[5]).read_text())
        return 0, {"view": json.dumps(sample()) if args[1] == "issue" else json.dumps({"owner": {"login": OWNER}}),
                   "comment": ""}[args[2]], ""
    monkeypatch.setattr(cloud_runner, "call", call)
    assert cloud_runner.gh_read(7) == sample() and cloud_runner.gh_owner() == OWNER
    cloud_runner.gh_post(7, "The comment.")
    assert seen[0] == ["gh", "issue", "view", "7", "--json", "title,body,author,comments"]
    assert seen[1] == ["gh", "repo", "view", "--json", "owner"]
    assert seen[2][:5] == ["gh", "issue", "comment", "7", "--body-file"] and seen[3] == "The comment."


def test_a_gh_failure_stops_loudly(monkeypatch):
    monkeypatch.setattr(cloud_runner, "call", lambda args: (1, "", "could not resolve to an issue"))
    with pytest.raises(RuntimeError, match="could not resolve"):
        cloud_runner.gh_read(7)


def run_main(monkeypatch, issue, argv):
    """main, end to end, with gh, the agents and the trust checks faked: what ran and what was posted."""
    rig = Rig(issue)
    monkeypatch.setattr(cloud_runner, "gh_read", lambda n: rig.read())
    monkeypatch.setattr(cloud_runner, "gh_owner", lambda: OWNER)
    monkeypatch.setattr(cloud_runner, "gh_post", lambda n, body: rig.post(body))
    monkeypatch.setattr(agents, "get", rig.agent)
    monkeypatch.setattr(work_runner, "run_command", rig.command)
    assert cloud_runner.main(["--issue", "12", "--once", *argv]) == 0
    return rig


def test_the_cli_trusts_logins_given_with_trust_and_no_stranger(monkeypatch):
    issue = sample()
    tested = {"roles": {}, "steps": [passed("build", "claude-cloud"), passed("test", "gemini")]}
    issue["comments"] += [comment(block(work=tested), "a-stranger", "NONE"), comment(block(), "cloud-bot", "NONE")]
    rig = run_main(monkeypatch, issue, ["--trust", "cloud-bot"])
    assert [(r, n) for r, n, _ in rig.ran] == [("build", "claude-cloud")]
    assert rig.latest()["work"]["steps"][0]["agent"] == "claude-cloud"
    assert "comment 2: by a-stranger" in rig.posted[0].splitlines()[0]


def test_the_cli_reads_the_owners_body_by_the_repository_owner(monkeypatch):
    issue = sample()
    issue["comments"] = []
    rig = run_main(monkeypatch, issue, [])
    assert [(r, n) for r, n, _ in rig.ran] == [("build", "claude-cloud")]


# End to end: the sample work order read from the GitHub issue fixture, pass after pass

def test_the_sample_issue_is_built_by_claude_cloud_tested_by_gemini_and_waits_for_ben(monkeypatch):
    monkeypatch.setenv("GEMINI_API_KEY", "fake-key")
    rig = Rig()
    before = cloud_issue.work_order(sample(), owner=OWNER)["work"]
    writes = []
    real_open = builtins.open

    def no_writes(file, mode="r", *a, **k):
        if any(m in mode for m in "wax+"):
            writes.append(file)
        return real_open(file, mode, *a, **k)
    monkeypatch.setattr(builtins, "open", no_writes)
    monkeypatch.setattr(io, "open", no_writes)
    passes = rig.passes()
    monkeypatch.undo()

    assert writes == []
    assert [(role, name) for role, name, _ in rig.ran] == [("build", "claude-cloud"), ("test", "gemini"),
                                                           ("review", "claude-cloud")]
    assert [p["ran"] for p in passes] == [True, True, True, False] and len(rig.posted) == 3
    assert rig.commands == [cmd for _, cmd in work_runner.TRUST_CHECKS]

    seen = sample()
    for n, body in enumerate(rig.posted, 1):
        seen["comments"].append(comment(body))
        order = cloud_issue.work_order(seen, owner=OWNER)
        assert order["task"] == TITLE and order["source"] == f"comment {n + 1}" and order["problems"] == []
        assert order["work"]["steps"][:len(before["steps"])] == before["steps"]
        assert len(order["work"]["steps"]) == len(before["steps"]) + n
    work = order["work"]
    assert work_order.stage(cloud_runner.cloud_task(order)) == "waiting for Ben"
    assert "waiting for Ben" in rig.posted[-1].splitlines()[0]

    build, test, review = work["steps"][1:]
    assert build["agent"] == "claude-cloud" and build["attempts"] == 2 and test["agent"] == "gemini" != build["agent"]
    assert [s["result"] for s in (build, test, review)] == ["passed"] * 3
    walkthrough = next(d for d in work["documents"] if d["type"] == "walkthrough")
    assert walkthrough["by"] == "gemini" and all(p in walkthrough["body"] for p in work_prompts.WALKTHROUGH_PARTS)
    assert next(d for d in work["documents"] if d["type"] == "build review")["by"] == "claude-cloud"
    assert work["cost"] == {"claudeTokens": 20, "geminiTokens": 5, "qwenMinutes": 4.5, "qwenTokens": 0}
    assert work["roles"] == {"build": "qwen"}


def test_an_issue_posted_before_planner_put_the_documents_back_waits_and_says_so_once():
    """"Planner: keep finished work orders' documents outside the main Planner file"."""
    work = {"roles": {}, "steps": [], "checks": [], "cost": {}, "documents": [
        {"type": "cards", "round": 1, "body": "", "submittedAt": "2026-12-20T00:00:00Z", "by": "claude"}]}
    issue, posted = {**sample(), "body": block(work=work), "comments": []}, []
    got = cloud_runner.one_pass(lambda: issue, posted.append, owner=OWNER, get_agent=lambda name: pytest.fail("ran"))
    assert not got["ran"] and got["summary"].startswith("Waiting: the text of its documents") and len(posted) == 1
