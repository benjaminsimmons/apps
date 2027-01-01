"""Taking one step of a task's work order, shared by every runner (the Mac runner, the Planner watcher and the cloud
runner): pick the role and the agent, write Ben's approved cards into the checkout, run the agent on every card, run
the trust checks after a build or fix, queue the cards built, and record the step in the work order. Where the step
runs and where it is written are the runner's business.
"""

import pathlib, subprocess

import agents
from agents import contract
import browser_port, other_tests, qwen_build, work_branch, work_brief, work_cards, work_order, work_prompts, work_queue, work_step
import walk_through
from work_files import read_cards
from work_trust import TRUST_CHECKS

TRUSTED_ROLES = ("build", "fix")
FIX_CHANGED = "the fix changed a file"


def run_command(cmd, cwd, limit=1800):
    """(exit code, the output's last part), for one trust check."""
    try:
        done = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=limit)
        return done.returncode, (done.stdout + done.stderr)[-2000:]
    except (OSError, subprocess.TimeoutExpired) as e:
        return 1, str(e)


def port_was_busy(checks):
    return any(c["name"] == "browser tests" and not c["passed"] and (c.get("output") or "").startswith(browser_port.PORT_BUSY)
               for c in checks)


def trust(run, folder, which=TRUST_CHECKS):
    """Every trust check (or those in `which`), run in the folder, each recorded with its output. The browser tests
    wait for their port first; if it never frees they are recorded as not run, for the step to be tried again."""
    checks = []
    for name, cmd in which:
        note = ""
        if name == "browser tests":
            free, note = browser_port.wait_for_port()
            if not free:
                checks.append(work_step.check(name, False, f"{note}, after {browser_port.PORT_WAIT // 60} minutes; not run"))
                continue
        code, output = run(cmd, folder)
        checks.append(work_step.check(name, code == 0, (note + "\n" if note else "") + output))
    return checks


def brief_checks(task, brief, agent, run, folder):
    """After a build or fix from a brief: that it changed only what it may, then, with its files recorded for
    provenance, every trust check. A stray file fails the step before the slow checks."""
    files = work_step.check(*work_brief.files_check(folder, brief))
    if not files["passed"]:
        return [files]
    work_brief.record(folder, task["title"], agent)
    return [files, *trust(run, folder)]


def round_for(role, task):
    if role == "cards":
        cards = work_order.latest_round(task, "cards")
        return cards["round"] + 1 if cards else 1
    return work_order.current_round(task)


def run_step(task, role, settings, get_agent, run, folder, now=contract.now):
    """Runs the role on the task: (the new work order, the log line)."""
    name = work_order.agent_for(role, task, settings)
    round_ = round_for(role, task)
    if role == "build":   # never before a fix: the checkout's cards are built, and an earlier fix may have changed them
        work_cards.write_approved(task, folder)   # Ben's approved cards go into spec/cards/ before they are built
    cards = read_cards(task, folder) if role == "test" else None
    brief = work_brief.of(task) if role in TRUSTED_ROLES else ""
    job = agents.Job(task=task["title"], role=role, round=round_, folder=folder,
                     prompt=work_prompts.prompt_for(role, task, round_, cards=cards, agent=name, folder=folder),
                     cards=work_prompts.card_paths(task, folder) if role in TRUSTED_ROLES else [], brief=brief)
    before = work_branch.files_state(folder) if role == "fix" else None
    result = get_agent(name).run(job)
    idle = result.passed and before is not None and work_branch.files_state(folder) == before
    checks = [work_step.check(FIX_CHANGED, False, "no file was changed")] if idle else \
        brief_checks(task, brief, name, run, folder) if brief and result.passed else \
        trust(run, folder) if role in TRUSTED_ROLES and result.passed else []
    if role == "test" and result.passed and work_prompts.has_parts(result.output):   # followed on the real screens, whoever wrote it
        walked, shots, tokens = walk_through.try_it(task, result.output, folder, round_, work_order.attempts(task, role))
        checks.append(walked)
        result.output += shots
        result.cost["geminiTokens"] = result.cost.get("geminiTokens", 0) + tokens
        result.log["tokens"] = result.log.get("tokens", 0) + tokens
    if port_was_busy(checks):   # not the builder's failure: no step is recorded, so it is not counted as a try
        return task["work"], {"time": now(), "task": task["title"], "role": role, "agent": name, "passed": False,
                              "result": "waited", "note": f"{browser_port.PORT_BUSY}; the {role} runs again next pass, not counted"}
    work, ok = work_step.record(task["work"], role=role, agent=name, result=result, trust=checks,
                                attempts=work_order.attempts(task, role), round_=round_, at=now(),
                                cards=list(cards or {}))
    if ok and job.cards:
        work_queue.built(pathlib.Path(folder), [c.name for c in job.cards])   # so the queue lists them and reports IDLE
    step = work["steps"][-1]
    if idle:   # the old code would pass every check, so an empty fix must not (work_order.ONLY_REPLIES)
        step["note"] = ("changed no file, so nothing is fixed. It said: " + (result.output or "nothing").strip())[:800]
    elif role in TRUSTED_ROLES and not ok and qwen_build.TESTS_BROKEN in (result.output or ""):
        found = [ln for ln in result.output.splitlines() if qwen_build.TESTS_BROKEN in ln or "error TS" in ln]
        step["note"] = work_order.BACK_TO_CARDS + "\n".join(found)[:1500]
    elif role in TRUSTED_ROLES and not ok and not brief:   # a brief's builder may change any test, so none is another card's
        said = "\n".join([result.output or ""] + [c.get("output") or "" for c in result.checks + checks if not c["passed"]])
        if broke := other_tests.outside(said, job.cards):
            step["note"] = work_order.BACK_TO_CARDS + other_tests.note(broke)
    line = {"time": step["at"], "task": task["title"], "role": role, "agent": name, "passed": ok,
            "result": step["result"], "attempts": step["attempts"], "minutes": step["minutes"],
            "tokens": result.log.get("tokens", 0), "checks": {c["name"]: c["passed"] for c in result.checks + checks}}
    return work, line


def hand_off(task, role):
    """The tries at the role ran out: one step handing it on, and its log line. No agent runs."""
    agent = [s for s in task["work"]["steps"] if s["role"] == role][-1]["agent"]
    work = work_step.hand_off(task["work"], role=role, agent=agent, tries=work_order.failed_in_a_row(task, role))
    step = work["steps"][-1]
    return work, {"time": step["at"], "task": task["title"], "role": role, "agent": agent, "passed": False,
                  "result": "handed off", "note": step["note"]}


def recheck(task, run, folder, now=contract.now):
    """Before a test or review: the trust checks the standing build never ran (a check added since), run now.
    None when there are none or they pass; else (the work order with a failed build step, the log line)."""
    steps, built = task["work"]["steps"], work_order.standing_builds(task)
    if not built:
        return None
    i = max(n for n, st in enumerate(steps) if st is built[-1])
    since = steps[i - 1]["at"] if i > 0 else ""
    ran = {c["name"] for c in task["work"].get("checks", []) if c.get("passed") and since < c.get("at", "") <= steps[i]["at"]}
    missing = [(name, cmd) for name, cmd in TRUST_CHECKS if name not in ran]
    checks = trust(run, folder, missing) if missing else []
    failed = [c["name"] for c in checks if not c["passed"]]
    if not failed:
        return None
    at = now()
    step = {"role": "build", "agent": built[-1]["agent"], "attempts": 1, "minutes": 0, "result": "failed", "at": at,
            "note": work_order.RECHECK_FAILED + ", ".join(failed)}
    work = work_step.appended(task["work"], step, checks)
    return work, {"time": at, "task": task["title"], "role": "build", "agent": step["agent"], "passed": False,
                  "result": "failed", "note": step["note"], "checks": {c["name"]: c["passed"] for c in checks}}


def take_step(task, settings, *, get_agent, run, folder, act_on_decisions=False, allowed=lambda role: True,
              now=contract.now):
    """The task's next step, for every runner: (role, the new work order, the log line), or None when there is no
    step or `allowed(role)` says not now. When the role's tries ran out it is handed off and no agent runs."""
    role = work_order.next_step(task, settings, act_on_decisions=act_on_decisions)
    if role is None or not allowed(role):
        return None
    task = {**task, "work": work_order.without_waiting(task["work"])}   # it waits no longer
    if work_order.out_of_tries(task, role):
        return (role, *hand_off(task, role))
    if role in ("test", "review"):
        undone = recheck(task, run, folder, now)
        if undone:
            return ("build", *undone)
    return (role, *run_step(task, role, settings, get_agent, run, folder, now))
