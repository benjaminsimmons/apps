"""Tests for the work order's pure logic: the fingerprint, the decisions, the stage (as the app works it out, from
spec/fixtures/stage-cases.json), which agent does a role, and the next step. Nothing here reads a file but the
fixture, or runs anything. Run: python3 -m pytest spec"""

import hashlib, json, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_order as wo
from agents import contract

CASES = json.loads((pathlib.Path(__file__).resolve().parent / "fixtures" / "stage-cases.json").read_text())["cases"]
T0 = "2026-12-21T09:00:00Z"


def step(role, agent="qwen", result="passed"):
    return {"role": role, "agent": agent, "attempts": 1, "minutes": 1, "result": result, "at": T0}


def doc(type_, round_=1, body="Body.", by="claude"):
    return {"type": type_, "round": round_, "body": body, "submittedAt": T0, "by": by}


def decision(type_, round_=1, answer="approve", body="Body.", at="2026-12-21T10:00:00Z"):
    return {"documentType": type_, "round": round_, "answer": answer, "fingerprint": wo.fingerprint(body), "at": at}


def task(steps=(), documents=(), decisions=None, roles=None, **more):
    work = {"roles": roles or {}, "steps": list(steps), "checks": [],
            "cost": {"claudeTokens": 0, "geminiTokens": 0, "qwenMinutes": 0}, "documents": list(documents), **more}
    t = {"id": "t1", "title": "Add a recipe box", "updatedAt": T0, "work": work}
    if decisions is not None:
        t["decisions"] = list(decisions)
    return t


BUILT_AND_TESTED = [step("build", "qwen"), step("test", "gemini")]
REVIEWED = [doc("walkthrough", by="gemini"), doc("build review")]
SENT_BACK = task(BUILT_AND_TESTED, REVIEWED, [decision("build review", answer="send back")])


# The fingerprint and the decisions

# Values printed by the app's own fingerprint() in src/planner/decisions.ts (cyrb53), run with node.
APP_FINGERPRINTS = [("", "0bdcb81aee8d83"), ("a", "1c2ba782c97901"),
                    ("The build review, round 1.\nLine two.", "0c74c94b5a5242"),
                    ("caf\u00e9 \u2713 \U0001F600", "10fc6430b0ebfd"), ("x" * 1000, "1a7942aee5273b")]


@pytest.mark.parametrize("body,expected", APP_FINGERPRINTS)
def test_the_fingerprint_is_the_apps_cyrb53_of_the_body(body, expected):
    assert wo.fingerprint(body) == expected
    assert len(wo.fingerprint(body)) == wo.FINGERPRINT_LENGTH == 14


def test_a_fingerprint_matches_only_the_exact_body():
    assert wo.fingerprint_matches(decision("cards", body="A."), "A.")
    assert not wo.fingerprint_matches(decision("cards", body="A."), "A. ")


def test_the_latest_round_and_the_decision_on_it_are_the_last_written():
    t = task(documents=[doc("build review", 1), doc("build review", 2, "Two.")],
             decisions=[decision("build review", 2, "send back", "Two."), decision("build review", 2, "approve", "Two.")])
    latest = wo.latest_round(t, "build review")
    assert latest["round"] == 2 and wo.document(t, "build review", 1)["round"] == 1
    assert wo.decision_on(t, latest)["answer"] == "approve" and wo.approved(t, "build review")
    assert wo.latest_round(t, "cards") is None and wo.decision_on(t, None) is None


# The stage: the same cases the app can run

@pytest.mark.parametrize("case", CASES, ids=[c["name"] for c in CASES])
def test_the_stage_matches_the_shared_cases(case):
    assert wo.stage(case["task"]) == case["stage"]


def test_the_shared_cases_cover_every_stage():
    assert {c["stage"] for c in CASES} == {"cards", "build", "test", "review", "waiting for Ben", "sent back",
                                           "approved", "released", "dropped"}


def test_the_stage_ignores_the_settings_and_a_task_with_no_work_order_has_none():
    assert wo.stage(task(), {"claudeRunningLow": True, "roles": {"cards": ["gemini"]}}) == "build"
    assert wo.stage({"id": "x", "title": "No work"}) is None and wo.next_step({"id": "x"}) is None


# The next step

@pytest.mark.parametrize("t, expected", [
    (task(), "build"), (task(touchesSavedData=True), "cards"),
    (task(roles={"cards": "claude"}), "cards"), (task(documents=[doc("cards")], roles={"cards": "claude"}), "build"),
    (task(documents=[doc("cards", by="gemini")]), None),
    (task(documents=[doc("cards", by="gemini")], decisions=[decision("cards", answer="send back")]), "cards"),
    (task([step("build")]), "test"), (task(BUILT_AND_TESTED, [REVIEWED[0]]), "review"),
    (task(BUILT_AND_TESTED, REVIEWED), None), (task(BUILT_AND_TESTED, REVIEWED, [decision("build review")]), None),
    (task(decisions=[decision("cards", answer="drop")]), None),
], ids=["build", "cards", "cards agent named", "cards written, no approval needed", "cards waiting", "cards sent back", "test", "review", "waiting", "approved", "dropped"])
def test_the_next_step_for_each_stage(t, expected):
    assert wo.next_step(t) == expected


def test_a_sent_back_task_waits_unless_the_runner_acts_on_decisions():
    assert wo.stage(SENT_BACK) == "sent back" and wo.next_step(SENT_BACK) is None


def test_acting_on_decisions_a_sent_back_task_is_fixed_then_tested_and_reviewed_as_a_new_round():
    assert wo.next_step(SENT_BACK, act_on_decisions=True) == "fix" and wo.current_round(SENT_BACK) == 1
    fixed = task([*BUILT_AND_TESTED, step("fix", "claude")], REVIEWED, SENT_BACK["decisions"])
    assert wo.stage(fixed) == "sent back"
    assert wo.next_step(fixed, act_on_decisions=True) == "test" and wo.current_round(fixed) == 2
    fixed["work"]["steps"].append(step("test", "gemini"))
    assert wo.next_step(fixed, act_on_decisions=True) == "review" and wo.current_round(fixed) == 2
    again = task(fixed["work"]["steps"], [*REVIEWED, doc("build review", 2, "Two.")], SENT_BACK["decisions"])
    assert wo.stage(again) == "waiting for Ben" and wo.next_step(again, act_on_decisions=True) is None


def test_a_fix_is_never_tested_by_the_model_that_made_it():
    fixed = task([*BUILT_AND_TESTED, step("fix", "claude")], REVIEWED, SENT_BACK["decisions"], roles={"test": "claude"})
    assert wo.changed_by(fixed) == "claude" and wo.agent_for("test", fixed) == "gemini"
    gone = task([*fixed["work"]["steps"], step("test", "gemini", "handed off")], REVIEWED, SENT_BACK["decisions"])
    assert wo.agent_for("test", gone) == "qwen"   # Claude changed it last, so Qwen may test it


def test_attempts_count_the_failures_in_a_row_and_a_hand_off_starts_again():
    t = task([step("build", result="failed")] * wo.MAX_ATTEMPTS)
    assert wo.attempts(t, "build") == wo.MAX_ATTEMPTS + 1 and wo.out_of_tries(t, "build")
    handed = task([*t["work"]["steps"], step("build", "qwen", "handed off")])
    assert wo.attempts(handed, "build") == 1 and not wo.out_of_tries(handed, "build")


# Which agent does a role

def test_the_tasks_own_role_wins_then_the_first_agent_on_the_ladder():
    settings = {"roles": {"review": ["gemini", "claude"]}}
    assert wo.agent_for("review", task(roles={"review": "qwen"}), settings) == "qwen"
    assert wo.agent_for("review", task(), settings) == "gemini"


def test_with_no_settings_the_default_ladder_is_used_and_claude_fixes_first():
    for role in ("cards", "build", "fix", "review"):
        assert wo.agent_for(role, task()) == wo.DEFAULT_ROLES[role][0]
    assert wo.DEFAULT_ROLES["fix"][0] == "claude"


def test_the_tester_is_never_the_builder():
    settings = {"roles": {"test": ["qwen", "gemini"]}}
    assert wo.agent_for("test", task([step("build", "qwen")]), settings) == "gemini"
    assert wo.agent_for("test", task([step("build", "qwen")], roles={"test": "qwen"}), settings) == "gemini"
    assert wo.agent_for("test", task(), settings, builder="gemini") == "qwen"


def test_the_tester_is_never_the_builders_model_under_another_name():
    assert wo.model_of("claude-cloud") == "claude" and wo.model_of("claude") == "claude" and wo.model_of("gemini") == "gemini"
    cloud = {"roles": {"test": ["gemini", "claude-cloud"]}}
    built_on_the_mac = task([step("build", "claude"), step("test", "gemini", "handed off")])
    assert wo.agent_for("test", built_on_the_mac, cloud) is None and wo.next_step(built_on_the_mac, cloud) is None
    built_in_the_cloud = task([step("build", "claude-cloud")])
    assert wo.agent_for("test", built_in_the_cloud, {"roles": {"test": ["claude", "gemini"]}}) == "gemini"


def test_the_builder_is_whoever_last_passed_a_build_not_a_fix():
    t = task([step("build", "qwen"), step("fix", "claude")])
    assert wo.builder_of(t) == "qwen"


def test_an_agent_that_handed_off_gives_way_to_the_next_on_the_ladder():
    settings = {"roles": {"build": ["qwen", "claude"]}}
    t = task([step("build", "qwen", "handed off")])
    assert wo.agent_for("build", t, settings) == "claude"
    t = task([step("build", "qwen", "handed off")], roles={"build": "qwen"})
    assert wo.agent_for("build", t, settings) == "claude"


def test_when_the_ladder_runs_out_the_runner_waits_and_never_reaches_beyond_it():
    only_qwen = {"roles": {"test": ["qwen"], "build": ["qwen"]}}
    built = task([step("build", "qwen")])
    assert wo.agent_for("test", built, only_qwen) is None and wo.next_step(built, only_qwen) is None
    handed = task([step("build", "qwen", "handed off")])
    assert wo.agent_for("build", handed, only_qwen) is None and wo.next_step(handed, only_qwen) is None


def test_claude_running_low_moves_cards_to_gemini_leaves_a_qwen_build_alone_and_makes_a_fix_wait():
    low = {"claudeRunningLow": True, "roles": {"fix": ["claude", "gemini"], "cards": ["claude"], "build": ["qwen"]}}
    assert wo.agent_for("fix", task(), low) is None
    assert wo.agent_for("cards", task(), low) == "gemini"
    assert wo.agent_for("build", task(), low) == "qwen"


def test_claude_running_low_moves_a_claude_review_to_gemini_the_tasks_own_choice_included_and_a_build_to_qwen():
    low = {"claudeRunningLow": True, "roles": {"review": ["claude"], "build": ["claude-cloud", "qwen"]}}
    assert wo.agent_for("review", task(), low) == "gemini"
    assert wo.agent_for("review", task(roles={"review": "claude"}), low) == "gemini"
    assert wo.agent_for("build", task(), low) == "qwen"   # never Gemini, which cannot change files
    assert wo.agent_for("review", task(roles={"review": "claude"}), {"roles": {"review": ["claude"]}}) == "claude"


def test_gemini_never_builds_or_fixes_whoever_chose_it():
    """"Build queue: a build or fix never goes to an agent that cannot change files"."""
    chosen = {"roles": {"build": ["gemini", "claude"], "fix": ["claude", "gemini"]}}
    assert wo.agent_for("build", task(roles={"build": "gemini"}), chosen) == "claude"
    assert wo.agent_for("fix", task([step("fix", "claude", "handed off")]), chosen) is None
    assert wo.agent_for("fix", task(), {"roles": {"fix": ["gemini"]}}) == "claude"


OUT_OF_AGENTS = [step("build", "qwen", "handed off"), {**step("build", "claude", "failed"), "note": "failed: browser tests"},
                 step("build", "claude", "handed off")]


def test_a_task_with_no_agent_left_says_why_once():
    """"Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"."""
    stuck = task(OUT_OF_AGENTS)
    told = wo.told_stopped(stuck, {}, "2026-12-21T11:00:00Z")
    said = told["checks"][-1]
    assert said["name"] == wo.STOPPED and not said["passed"]
    assert "the build step" in said["output"] and "Claude and Qwen" in said["output"] and "failed: browser tests" in said["output"]
    assert wo.told_stopped({**stuck, "work": told}, {}, "2026-12-21T12:00:00Z") is None


def test_a_task_an_agent_can_still_take_or_that_waits_for_ben_or_claude_is_not_stopped():
    low = {"claudeRunningLow": True}
    assert wo.told_stopped(task(), {}, "T") is None
    assert wo.told_stopped(task(BUILT_AND_TESTED, REVIEWED), {}, "T") is None
    assert wo.told_stopped(SENT_BACK, low, "T", True) is None and wo.told_stopped(SENT_BACK, {}, "T") is None


def test_try_again_gives_the_step_back_to_its_agents_and_clears_the_stop():
    told = wo.told_stopped(task(OUT_OF_AGENTS), {}, "2026-12-21T11:00:00Z")
    again = {**task(), "work": {**told, "triedAgainAt": "2026-12-21T12:00:00.000Z"}}
    assert wo.next_step(again) == "build" and wo.agent_for("build", again) == "qwen" and wo.attempts(again, "build") == 1
    assert wo.without_waiting(again["work"])["checks"] == []
    once_more = [{**s, "at": "2026-12-21T13:00:00Z"} for s in OUT_OF_AGENTS]
    stuck = {**again, "work": {**again["work"], "steps": OUT_OF_AGENTS + once_more}}
    assert wo.told_stopped(stuck, {}, "2026-12-21T14:00:00Z")["checks"][-1]["at"] == "2026-12-21T14:00:00Z"


def test_a_fix_waits_for_claude_and_the_task_says_so_once():
    low = {"claudeRunningLow": True}
    assert wo.waits_for_claude(SENT_BACK, low, True) == "fix"
    assert wo.waits_for_claude(SENT_BACK, {}, True) is None and wo.waits_for_claude(task(), low, True) is None
    told = wo.told_to_wait(SENT_BACK, "fix", "T")
    assert told["checks"][-1]["name"] == wo.WAITING_FOR_CLAUDE and "the fix has not started" in told["checks"][-1]["output"]
    assert wo.told_to_wait({**SENT_BACK, "work": told}, "fix", "U") is None
    assert wo.without_waiting(told)["checks"] == SENT_BACK["work"].get("checks", [])


def test_running_low_claude_is_still_the_fallback_once_gemini_hands_off():
    low = {"claudeRunningLow": True, "roles": {"review": ["claude"]}}
    assert wo.agent_for("review", task([step("review", "gemini", "handed off")]), low) == "claude"


def test_running_low_the_tester_is_still_never_the_builders_model():
    low = {"claudeRunningLow": True, "roles": {"test": ["claude"]}}
    assert wo.agent_for("test", task([step("build", "gemini")]), low) == "claude"


def test_partial_settings_fall_back_to_the_defaults():
    s = wo.agent_settings({"roles": {"build": ["claude"]}, "paused": True})
    assert s["roles"]["build"] == ["claude"] and s["roles"]["review"] == wo.DEFAULT_ROLES["review"]
    assert s["paused"] is True and s["waitingLimit"] == 5 and s["claudeRunningLow"] is False
    assert wo.agent_settings(None) == wo.agent_settings({})


def test_the_roles_are_the_contracts():
    assert wo.ROLES is contract.ROLES


@pytest.mark.parametrize("role", ["deploy", ""])
def test_an_unknown_role_is_refused(role):
    with pytest.raises(ValueError):
        wo.agent_for(role, task())


def test_cards_sent_back_on_a_task_stuck_at_build_go_back_to_the_cards_author_then_the_builders_start_afresh():
    """'Build queue: new cards give the builders fresh tries': Qwen and Claude both handed the build off, Ben sent
    back the cards, so the cards author writes round 2 and the build starts again from the bottom of the ladder."""
    stuck = [step("cards", "claude"), step("build", "qwen", "handed off"),
             *[step("build", "claude", "failed")] * wo.MAX_ATTEMPTS, step("build", "claude", "handed off")]
    roles = {"cards": "claude", "build": "qwen"}
    t = task(stuck, [doc("cards")], [], roles)
    assert wo.next_step(t) is None
    sent = task(stuck, [doc("cards")], [decision("cards", answer="send back")], roles)
    assert wo.stage(sent) == "cards" and wo.next_step(sent) == "cards"
    rewritten = task([*stuck, step("cards", "claude")], [doc("cards"), doc("cards", 2, "Round two.")],
                     [decision("cards", answer="send back")], roles)
    assert wo.next_step(rewritten) == "build" and wo.agent_for("build", rewritten) == "qwen"
    assert wo.attempts(rewritten, "build") == 1 and not wo.handed_off(rewritten, "build")


def test_a_started_tasks_agents_move_as_the_shared_running_low_cases_say():
    """The same cases Planner's work order panel is tested against, so the two never disagree."""
    import json
    cases = json.loads((pathlib.Path(__file__).parent / "fixtures/running-low-cases.json").read_text())["cases"]
    for c in cases:
        steps = [step("build", c["builtBy"])] if c["builtBy"] else []
        settings = {"claudeRunningLow": c["low"], "roles": {c["role"]: [c["own"]]}}
        assert wo.agent_for(c["role"], task(steps, roles={c["role"]: c["own"]}), settings) == c["expect"], c


def test_an_approval_holds_once_planner_has_moved_the_documents_text():
    moved = {**doc("cards"), "body": "", "moved": {"fingerprint": wo.fingerprint("A."), "name": "Cards"}}
    t = task(documents=[moved], decisions=[decision("cards", body="A.")])
    assert wo.approved(t, "cards")
    moved["moved"]["fingerprint"] = wo.fingerprint("B.")
    assert not wo.approved(t, "cards")
