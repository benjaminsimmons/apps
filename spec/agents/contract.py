"""The one contract every agent meets: a Job goes in, a Result comes out, so agents can be swapped.

An agent is anything with a `name` and `run(job) -> Result`, registered under a name with `register`. The Result's
checks and cost have the same shape as the work order's `checks` and `cost` (~/dev/plans/briefs/ai-dev-2026-12-22-work-order.md until spec/work-order.md lands), and its log is one
line a runner appends to its log file.
"""

import json, pathlib, time
from dataclasses import dataclass, field

ROOT = pathlib.Path(__file__).resolve().parent.parent.parent
ROLES = ("cards", "build", "test", "fix", "review")
REGISTRY = {}


class UnknownAgent(KeyError):
    def __str__(self):
        return self.args[0]


@dataclass
class Job:
    task: str                      # the task's exact title
    role: str                      # one of ROLES
    round: int = 1
    prompt: str = ""
    cards: list = field(default_factory=list)   # the card files a build or fix builds, in order
    brief: str = ""                # the brief a build works from, in place of cards (spec/work_brief.py)
    folder: pathlib.Path | str = ROOT

    def __post_init__(self):
        if self.role not in ROLES:
            raise ValueError(f"unknown role {self.role!r}: a job's role is one of {', '.join(ROLES)}")


@dataclass
class Result:
    output: str
    checks: list = field(default_factory=list)   # [{name, passed, output, at}]
    log: dict = field(default_factory=dict)      # {time, agent, role, task, passed, minutes, tokens}
    passed: bool = False
    cost: dict = field(default_factory=dict)     # {claudeTokens, geminiTokens, qwenMinutes, qwenTokens, and Claude's split}


def minutes_since(start):
    """Minutes since `start`, a time.monotonic() reading, to two places."""
    return round((time.monotonic() - start) / 60, 2)


def now():
    """The time now in UTC, as ISO with a Z (2026-12-22T10:00:00Z), so every `at` sorts with the app's."""
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


# Claude's tokens apart: cache writes count as input; cache reads are kept but left out of claudeTokens
CLAUDE_SPLIT = ("claudeInputTokens", "claudeOutputTokens", "claudeCacheReadTokens")


def check(name, passed, output=""):
    return {"name": name, "passed": bool(passed), "output": output, "at": now()}


def result(agent, job, output, checks, minutes=0.0, cost=None, tokens=None):
    """The Result for one run: it passes only when it has checks and every one passed."""
    cost = {"claudeTokens": 0, "geminiTokens": 0, "qwenMinutes": 0, "qwenTokens": 0, **{k: 0 for k in CLAUDE_SPLIT}, **(cost or {})}
    passed = bool(checks) and all(c["passed"] for c in checks)
    tokens = cost["claudeTokens"] + cost["geminiTokens"] if tokens is None else tokens
    log = {"time": now(), "agent": agent, "role": job.role, "task": job.task, "passed": passed,
           "minutes": round(minutes, 2), "tokens": tokens}
    return Result(output, checks, log, passed, cost)


def failed(agent, job, why, minutes=0.0):
    """A Result for a run that could not happen: one failed check saying why."""
    return result(agent, job, why, [check(f"{agent} ran", False, why)], minutes)


def prompt_of(job):
    """The job's own prompt, else its first card's text."""
    if job.prompt or not job.cards:
        return job.prompt
    return pathlib.Path(job.cards[0]).read_text()


def log_line(result):
    """The Result's log as one JSON line, with no newline in it."""
    return json.dumps(result.log)


def register(name, factory):
    """`factory()` makes the agent; registering a name again replaces the agent behind it."""
    REGISTRY[name] = factory


def get(name):
    if name not in REGISTRY:
        raise UnknownAgent(f"no agent is registered as {name!r}; the agents are: {', '.join(names())}")
    return REGISTRY[name]()


def names():
    return sorted(REGISTRY)
