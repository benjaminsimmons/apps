"""One run of an agent, added to a task's work order: the step, its checks, its cost and the document it sent.
Pure apart from the clock: a new work order comes back, the old one is untouched. Steps, checks and documents are
only ever appended.
"""

import copy

import document_standards, review_text, work_brief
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


def standard_check(role, output, at=None):
    """For a role that writes a document: its word limit and headings (spec/document_standards.py), so a long or bare
    reply never reaches Ben."""
    if role not in DOCUMENT_FOR_ROLE:
        return []
    why = document_standards.wrong(DOCUMENT_FOR_ROLE[role], output)
    return [check(document_standards.NAME, not why, why, at)]   # the step's own time, which ties the two together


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


def record(work, *, role, agent, result, trust, attempts, round_, at=None):
    """(the work order with this run added, whether it passed). It passes only when the agent passed and every
    extra check passed. An agent whose Result log says "handed off" is recorded as having handed the role off."""
    at = at or contract.now()
    extra = list(trust) + standard_check(role, result.output, at) + review_check(role, result.output, round_)
    if role == "cards":
        extra.append({**work_brief.check(result.output), "at": at})   # the runner must be able to build from it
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
