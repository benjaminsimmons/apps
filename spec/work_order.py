"""A task's work order, worked out: the stage (as the app's src/planner/stage.ts works it out, from `work` and
`decisions` only), the agent for a role, and the next step. Pure: it reads a task and the Agents settings and changes
nothing. What every runner must respect across tasks (paused, the waiting limit) is the runner's job, not this.
The decision helpers live in work_decisions.py and the step helpers in work_steps.py; both are offered here too.
"""

from agents.contract import ROLES
from work_decisions import (FINGERPRINT_LENGTH, approved, counts, decision_on, document,  # noqa: F401
                            fingerprint, fingerprint_matches, latest_round, work_of)
from work_steps import (BACK_TO_CARDS, MAX_ATTEMPTS, RECHECK_FAILED, attempts, cards_sent_back_by_build,  # noqa: F401
                        counted_steps, failed_in_a_row, fix_done, fix_tested, handed_off, out_of_tries, passed,
                        role_steps_since_passing, standing_builds)

DEFAULT_ROLES = {              # the ladder per role, cheapest first, when the Agents page has set none
    "cards": ["claude", "gemini"],
    "build": ["qwen", "claude"],
    "test": ["gemini", "qwen", "claude"],
    "fix": ["claude"],   # a Qwen fix builds the card again and never sees Ben's comments
    "review": ["claude", "gemini"],
}
EDIT_ROLES = ("build", "fix")
ONLY_REPLIES = ("gemini",)      # agents that answer with text and cannot change a file: never a build or a fix
#                                 ("Build queue: a build or fix never goes to an agent that cannot change files")
STOPPED = "stopped"                         # the check a task gets when no agent is left for its next step
WAITING_FOR_CLAUDE = "waiting for Claude"   # the check a task gets while its build or fix waits for Claude's limit
DEFAULTS = {"claudeRunningLow": False, "paused": False, "waitingLimit": 5}
MODEL_OF = {"claude-cloud": "claude"}   # agents that are one model under another name: never builder and tester both
STEP_FOR_STAGE = {"cards": "cards", "build": "build", "test": "test", "review": "review", "sent back": "fix"}


def agent_settings(settings):
    """The Agents settings with every missing part filled from the defaults."""
    settings = settings or {}
    roles = {role: list((settings.get("roles") or {}).get(role) or DEFAULT_ROLES[role]) for role in ROLES}
    return {**DEFAULTS, **{k: v for k, v in settings.items() if k != "roles"}, "roles": roles}


def model_of(agent):
    return MODEL_OF.get(agent, agent)


def cards_need_approval(task, settings=None):
    """Gemini writes or wrote the cards, or the task changes saved data. The settings play no part."""
    work = work_of(task)
    return bool(work.get("touchesSavedData")) or (work.get("roles") or {}).get("cards") == "gemini" or any(
        d["type"] == "cards" and d["by"] == "gemini" for d in work.get("documents", []))


def cards_awaited(task):
    """A cards agent is named and has not yet written a cards document: the cards come before the build."""
    return bool((work_of(task).get("roles") or {}).get("cards")) and latest_round(task, "cards") is None


def cards_sent_back(task):
    """Ben's latest answer on the latest cards round is send back, whoever wrote them and whether or not they needed
    approval ("Build queue: new cards give the builders fresh tries")."""
    cards = latest_round(task, "cards")
    return cards is not None and (decision_on(task, cards) or {}).get("answer") == "send back"


def builder_of(task, settings=None):
    """Whoever last passed a build (a fix does not count), else whoever would build it."""
    built = standing_builds(task)
    return built[-1]["agent"] if built else agent_for("build", task, settings)


def changed_by(task, settings=None):
    """Whose work the tester checks: the agent of the last passed fix when one came after the build, else the builder."""
    made = [s for s in counted_steps(task) if passed(s, "build", "fix")]
    return made[-1]["agent"] if made and made[-1]["role"] == "fix" else builder_of(task, settings)


def out_of_queue(task):
    """True when Ben has taken the task out of the build queue and not put it back."""
    return ((task.get("work") or {}).get("queue") or {}).get("out") is True


def stage(task, settings=None):
    """Where the task's work stands, or None with no work order. `settings` is accepted and ignored."""
    work = task.get("work")
    if work is None:
        return None
    if any(d["answer"] == "drop" for d in task.get("decisions") or []):
        return "dropped"
    if cards_awaited(task) or cards_sent_back(task) or (cards_need_approval(task) and not approved(task, "cards")):
        return "cards"
    built = standing_builds(task)
    if not built:
        return "build"
    if not any(passed(s, "test") and model_of(s["agent"]) != model_of(built[-1]["agent"]) for s in counted_steps(task)):
        return "test"
    review = latest_round(task, "build review")
    if review is None:
        return "review"
    if (decision_on(task, review) or {}).get("answer") == "send back":
        return "sent back"
    if not approved(task, "build review"):
        return "waiting for Ben"
    return "released" if any(c["name"] == "released" and c["passed"] for c in work.get("checks", [])) else "approved"


def current_round(task):
    """The build review round under way: the latest, or the next once a fix for a sent-back round has passed."""
    latest = latest_round(task, "build review")
    if latest is None:
        return 1
    sent = (decision_on(task, latest) or {}).get("answer") == "send back"
    return latest["round"] + 1 if sent and fix_done(task) else latest["round"]


def next_role(task, act_on_decisions=False):
    """The role the task needs now, whether or not an agent is left for it, or None when it waits on Ben (a build sent
    back too, unless `act_on_decisions`, as the Mac runner and the cloud runner do) or is finished."""
    now = stage(task)
    if now == "cards":
        cards = latest_round(task, "cards")
        if cards and (decision_on(task, cards) or {}).get("answer") != "send back":
            return None
        return "cards"
    if now == "sent back":
        if not act_on_decisions:
            return None
        if not fix_done(task):
            return "fix"
        return "review" if fix_tested(task) else "test"
    if now == "build" and cards_sent_back_by_build(task):
        return "cards"
    return STEP_FOR_STAGE.get(now)


def next_step(task, settings=None, act_on_decisions=False):
    """The role to run now, or None when the runner must wait: on Ben, or because no agent on the ladder is left."""
    role = next_role(task, act_on_decisions)
    return role if role and agent_for(role, task, settings) else None


def agent_for(role, task, settings=None, builder=None):
    """The task's own choice for the role, else the first on its ladder, leaving out agents that handed it off;
    the tester is never the model that built it, or that last fixed it. None when nobody on the ladder is left: never an agent beyond it. A build
    or fix goes only to an agent that can change files, and waits (None) while Claude, running low, is the only one."""
    if role not in ROLES:
        raise ValueError(f"unknown role {role!r}: a role is one of {', '.join(ROLES)}")
    s = agent_settings(settings)
    ladder = s["roles"][role]
    own = (work_of(task).get("roles") or {}).get(role)
    if role in EDIT_ROLES:
        ladder = [a for a in ladder if a not in ONLY_REPLIES] or DEFAULT_ROLES[role]
        own = None if own in ONLY_REPLIES else own
    gone = handed_off(task, role)
    builder = model_of(builder or changed_by(task, settings)) if role == "test" else None
    choices = [a for a in dict.fromkeys(([own] if own else []) + ladder) if a not in gone and model_of(a) != builder]
    if s["claudeRunningLow"] and choices and model_of(choices[0]) == "claude":
        if role in EDIT_ROLES:
            return next((a for a in choices if model_of(a) != "claude"), None)
        # Claude is running low: Gemini takes any step Claude would, the task's own choice included; Claude stays the fallback
        choices = [a for a in dict.fromkeys(["gemini", *choices]) if a not in gone and model_of(a) != builder] or choices
    return choices[0] if choices else None


def waits_for_claude(task, settings, act_on_decisions=False):
    """The build or fix that would run now but for Claude running low, or None."""
    if not (settings or {}).get("claudeRunningLow") or next_step(task, settings, act_on_decisions):
        return None
    role = next_step(task, {**settings, "claudeRunningLow": False}, act_on_decisions)
    return role if role in EDIT_ROLES else None


def without_waiting(work):
    """The work order without the checks saying why its next step has not started."""
    return {**work, "checks": [c for c in work.get("checks", []) if c["name"] not in (WAITING_FOR_CLAUDE, STOPPED)]}


def told_stopped(task, settings, at, act_on_decisions=False):
    """The work order saying no agent is left for its next step, with the last failure, or None when one is or it says
    so already. Claude running low is not a stop: that step starts by itself."""
    role = next_role(task, act_on_decisions)
    if role is None or agent_for(role, task, {**(settings or {}), "claudeRunningLow": False}):
        return None
    work = task["work"]
    if any(c["name"] == STOPPED and c["at"] > work.get("triedAgainAt", "") for c in work.get("checks", [])):
        return None
    tried = role_steps_since_passing(task, role)
    notes = [s["note"] for s in tried if s["result"] == "failed" and s.get("note")] or [s.get("note", "") for s in tried]
    gone = " and ".join(a.capitalize() for a in sorted(handed_off(task, role)))
    why = f"No agent is left for the {role} step. " + (f"{gone} used up every try. The last one said: {notes[-1]}." if tried
                                                     else "Choose one for it on the Agents page.")
    kept = without_waiting(work)
    return {**kept, "checks": [*kept["checks"], {"name": STOPPED, "passed": False, "at": at, "output": why[:1000]}]}


def told_to_wait(task, role, at):
    """The work order saying its build or fix waits for Claude, or None when it says so already."""
    why = (f"Claude is over its limit for now, so the {role} has not started. It starts by itself once Claude is back "
           "under its limits, which you can change on the Agents page.")
    work = task["work"]
    if any(c["name"] == WAITING_FOR_CLAUDE and c.get("output") == why for c in work.get("checks", [])):
        return None
    kept = without_waiting(work)
    return {**kept, "checks": [*kept["checks"], {"name": WAITING_FOR_CLAUDE, "passed": False, "at": at, "output": why}]}
