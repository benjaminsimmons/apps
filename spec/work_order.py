"""A task's work order, worked out: the stage (as the app's src/planner/stage.ts works it out, from `work` and
`decisions` only), the agent for a role, and the next step. Pure: it reads a task and the Agents settings and changes
nothing. What every runner must respect across tasks (paused, the waiting limit) is the runner's job, not this.
The decision helpers live in work_decisions.py and the step helpers in work_steps.py; both are offered here too.
"""

from agents.contract import ROLES
from work_decisions import (FINGERPRINT_LENGTH, approved, counts, decision_on, document,  # noqa: F401
                            fingerprint, fingerprint_matches, latest_round, work_of)
from work_steps import (BACK_TO_CARDS, MAX_ATTEMPTS, RECHECK_FAILED, attempts, cards_sent_back_by_build,  # noqa: F401
                        counted_steps, failed_in_a_row, fix_done, handed_off, out_of_tries, passed,
                        role_steps_since_passing, standing_builds)

DEFAULT_ROLES = {              # the ladder per role, cheapest first, when the Agents page has set none
    "cards": ["claude", "gemini"],
    "build": ["qwen", "claude"],
    "test": ["gemini", "qwen", "claude"],
    "fix": ["claude", "gemini"],   # Claude first: a Qwen fix builds the card again and never sees Ben's comments
    "review": ["claude", "gemini"],
}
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


def next_step(task, settings=None, act_on_decisions=False):
    """The role to run now, or None when the runner must wait: on Ben, on the Planner watcher (a task sent back,
    unless `act_on_decisions`, as the cloud runner does), or because no agent on the ladder is left."""
    now = stage(task)
    if now == "cards":
        cards = latest_round(task, "cards")
        if cards and (decision_on(task, cards) or {}).get("answer") != "send back":
            return None
        role = "cards"
    elif now == "sent back":
        if not act_on_decisions:
            return None
        role = "review" if fix_done(task) else "fix"
    elif now == "build" and cards_sent_back_by_build(task):
        role = "cards"
    else:
        role = STEP_FOR_STAGE.get(now)
    return role if role and agent_for(role, task, settings) else None


def agent_for(role, task, settings=None, builder=None):
    """The task's own choice for the role, else the first on its ladder, leaving out agents that handed it off;
    the tester is never the builder's model. None when nobody on the ladder is left: never an agent beyond it."""
    if role not in ROLES:
        raise ValueError(f"unknown role {role!r}: a role is one of {', '.join(ROLES)}")
    s = agent_settings(settings)
    ladder = s["roles"][role]
    own = (work_of(task).get("roles") or {}).get(role)
    gone = handed_off(task, role)
    builder = model_of(builder or builder_of(task, settings)) if role == "test" else None
    choices = [a for a in dict.fromkeys(([own] if own else []) + ladder) if a not in gone and model_of(a) != builder]
    if s["claudeRunningLow"] and choices and model_of(choices[0]) == "claude":
        # Claude is running low: Gemini takes any step Claude would, the task's own choice included; Claude stays the fallback
        choices = [a for a in dict.fromkeys(["gemini", *choices]) if a not in gone and model_of(a) != builder] or choices
    return choices[0] if choices else None
