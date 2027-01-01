"""What a work order's steps say: which passed, which count after a new cards round, and how many tries a role has
had. Pure, and read through spec/work_order.py, which offers every name here too."""

from work_decisions import latest_round, work_of

MAX_ATTEMPTS = 3               # failed tries in a row before the agent hands the role on to the next on the ladder


def passed(step, *roles):
    return step["role"] in roles and step["result"] == "passed"


BACK_TO_CARDS = "back to the cards: "   # a build step's note when the card's own tests stopped it


def cards_sent_back_by_build(task):
    """The last step is a build or fix the card's own tests stopped: the cards author writes the next cards round."""
    steps = work_of(task).get("steps", [])
    return bool(steps) and steps[-1]["role"] in ("build", "fix") and steps[-1]["result"] == "failed" and \
        str(steps[-1].get("note", "")).startswith(BACK_TO_CARDS)


RECHECK_FAILED = "re-checked and failed: "   # a build step's note when a passed build failed a trust check run later


def counted_steps(task):
    """The steps after the last passed cards step, or all of them: a new cards round is a fresh start."""
    steps = work_of(task).get("steps", [])
    last = max((i for i, s in enumerate(steps) if passed(s, "cards")), default=-1)
    return steps[last + 1:]


def standing_builds(task):
    """The passed builds since the last one a later re-check failed: a failed re-check undoes the builds before it."""
    steps = counted_steps(task)
    undone = max((i for i, s in enumerate(steps) if s["role"] == "build" and s["result"] == "failed"
                  and str(s.get("note", "")).startswith(RECHECK_FAILED)), default=-1)
    return [s for s in steps[undone + 1:] if passed(s, "build")]


def fix_done(task):
    """True when a fix has passed for the latest build review round sent back: one passing fix per round."""
    latest = latest_round(task, "build review")
    return latest is not None and sum(passed(s, "fix") for s in work_of(task).get("steps", [])) >= latest["round"]


def fix_tested(task):
    """True when a test has passed since the last passed fix, so its steps to try are for the build as it is now."""
    steps = work_of(task).get("steps", [])
    last = max((i for i, s in enumerate(steps) if passed(s, "fix")), default=-1)
    return any(passed(s, "test") for s in steps[last + 1:])


def role_steps_since_passing(task, role):
    """The role's steps since it last passed, since the last passed cards step (new cards give fresh tries), and since
    Try again was pressed in App Builder ("Build queue: when an agent uses up its tries at a build or fix, ...")."""
    steps = [s for s in (counted_steps(task) if role != "cards" else work_of(task).get("steps", [])) if s["role"] == role
             and s["at"] > work_of(task).get("triedAgainAt", "")]
    last = max((i for i, s in enumerate(steps) if s["result"] == "passed"), default=-1)
    return steps[last + 1:]


def failed_in_a_row(task, role):
    count = 0
    for s in reversed(role_steps_since_passing(task, role)):
        if s["result"] != "failed":
            break
        count += 1
    return count


def attempts(task, role):
    """Which try this is: one more than the failed tries of the role in a row."""
    return failed_in_a_row(task, role) + 1


def out_of_tries(task, role):
    return failed_in_a_row(task, role) >= MAX_ATTEMPTS


def handed_off(task, role):
    """The agents that handed the role on since it last passed."""
    return {s["agent"] for s in role_steps_since_passing(task, role) if s["result"] == "handed off"}
