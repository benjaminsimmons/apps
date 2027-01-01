"""One run of an agent, added to a task's work order: the step, its checks, its cost and the document it sent.
Pure apart from the clock: a new work order comes back, the old one is untouched. Steps, checks and documents are
only ever appended.
"""

import copy

import review_text, work_brief, work_cards, work_prompts
from agents import contract

DOCUMENT_FOR_ROLE = {"cards": "cards", "test": "walkthrough", "review": "build review"}
COST_KEYS = ("claudeTokens", "geminiTokens", "qwenMinutes", "qwenTokens")
STEP_TOKENS = ("claudeTokens", "geminiTokens", "qwenTokens", *contract.CLAUDE_SPLIT)   # what a step records of its own cost, shown on the work order


def empty_work():
    return {"roles": {}, "steps": [], "checks": [], "cost": {k: 0 for k in COST_KEYS}, "documents": []}


def check(name, passed, output="", at=None):
    """A check as the contract makes it; `at` only to stamp it with a given time."""
    made = contract.check(name, passed, output)
    return {**made, "at": at} if at else made


def walkthrough_check(role, output, cards=()):
    """For the tester only: its output must hold the walkthrough's three parts, and a "Cards checked:" line naming
    every card it was given, so a bare reply never passes as a test of the build."""
    if role != "test":
        return []
    ok = work_prompts.has_parts(output)
    missing = [p for p in work_prompts.WALKTHROUGH_PARTS if p.lower() not in output.lower()]
    said = " ".join(ln for ln in (output or "").splitlines() if ln.strip().lower().startswith(work_prompts.CARDS_CHECKED.lower()))
    unchecked = [c for c in cards if c not in said]
    return [check("walkthrough has its three parts", ok, "" if ok else f"missing: {', '.join(missing) or 'headings'}"),
            check("the tester checked every card it was given", not unchecked,
                  "" if not unchecked else f"no {work_prompts.CARDS_CHECKED} line naming: {', '.join(unchecked)}")]


def review_check(role, output, round_):
    """For the review of a build Ben sent back: it must say whether each thing he asked for was done, and what changed."""
    if role != "review" or round_ < 2:
        return []
    gone = review_text.missing(output)
    return [check("the review answers what was sent back", not gone, "" if not gone else f"missing: {', '.join(gone)}")]


def appended(work, step, checks=(), cost=None, document=None):
    new = {**empty_work(), **copy.deepcopy(work or {})}
    new["steps"] = new["steps"] + [step]
    new["checks"] = new["checks"] + list(checks)
    new["cost"] = {k: round(new["cost"].get(k, 0) + (cost or {}).get(k, 0), 2) for k in COST_KEYS}
    if document:
        new["documents"] = new["documents"] + [document]
    return new


def record(work, *, role, agent, result, trust, attempts, round_, at=None, cards=()):
    """(the work order with this run added, whether it passed). It passes only when the agent passed and every
    extra check passed. An agent whose Result log says "handed off" is recorded as having handed the role off."""
    at = at or contract.now()
    extra = list(trust) + walkthrough_check(role, result.output, cards) + review_check(role, result.output, round_)
    if role == "cards":
        found = work_brief.check(result.output) if work_brief.is_brief(result.output) else work_cards.check(result.output)
        extra.append({**found, "at": at})   # the runner must be able to build from them
    ok = result.passed and all(c["passed"] for c in extra)
    failed = [c["name"] for c in result.checks + extra if not c["passed"]]
    outcome = "handed off" if result.log.get("result") == "handed off" else "passed" if ok else "failed"
    step = {"role": role, "agent": agent, "attempts": attempts, "minutes": result.log.get("minutes", 0),
            "result": outcome, "at": at}
    if failed:
        step["note"] = "failed: " + ", ".join(failed)
    for key in STEP_TOKENS:
        if result.cost.get(key):
            step[key] = result.cost[key]
    document = None
    if outcome == "passed" and role in DOCUMENT_FOR_ROLE:
        document = {"type": DOCUMENT_FOR_ROLE[role], "round": round_, "body": result.output, "submittedAt": at, "by": agent}
    return appended(work, step, result.checks + extra, result.cost, document), outcome == "passed"


def hand_off(work, *, role, agent, tries, at=None):
    """The work order with one step saying the agent's tries at the role ran out, so the next agent takes it."""
    note = (f"tries ran out: {tries} failed attempts in a row by {agent}; the next agent on the {role} ladder "
            f"takes over, or the task waits for Ben when there is none")
    step = {"role": role, "agent": agent, "attempts": tries, "minutes": 0, "result": "handed off",
            "at": at or contract.now(), "note": note}
    return appended(work, step)
