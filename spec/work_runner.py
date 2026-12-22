"""The Mac runner: takes work orders from Planner and runs each task's next step with the agent the Agents page names.

    python3 spec/work_runner.py --once --planner "<Ben's Planner file>" [--copy <runner's copy>] [--copies <file> ...]

Before anything runs, it checks that Planner has the action its progress is written with, and refuses to start
without it. Each pass reads Ben's file and the copies, merges them (newest record wins; decisions and the Agents
settings from Ben's file only), and does nothing while the Agents page is paused. Otherwise, for each open task with
a work order, it runs the next step: no new build starts while `waitingLimit` tasks wait for Ben, and a task sent
back is left to the Planner watcher (spec/planner_watch.py). A build or fix is trusted only when the agent passed and
every trust check passed. The step goes to the runner's own copy through scripts/planner_edit.ts (prepare, then
write) and one line to the runner log. A task that fails is logged and the pass goes on.
"""

import argparse, json, pathlib, subprocess, sys, time

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import agents  # noqa: E402
from agents import contract  # noqa: E402
import work_cap, work_order, work_prompts, work_queue, work_step  # noqa: E402
from work_files import (COPY_NAME, PLANNER_EDIT, WritePathMissing, append_log, default_copies,  # noqa: E402,F401
                        default_copy, missing_actions, planner_edit, preflight, read_cards, read_planner, run_node)
from work_trust import TRUST_CHECKS  # noqa: E402,F401

ROOT = SPEC.parent
LOG = pathlib.Path.home() / "Library/Application Support/apps-runner/runner-log.jsonl"   # never inside the repo
TRUSTED_ROLES = ("build", "fix")
utc_now = contract.now


def run_command(cmd, cwd, limit=1800):
    """(exit code, the output's last part), for one trust check."""
    try:
        done = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=limit)
        return done.returncode, (done.stdout + done.stderr)[-2000:]
    except (OSError, subprocess.TimeoutExpired) as e:
        return 1, str(e)


def trust(run, folder):
    """Every trust check, run in the folder, each recorded with its output."""
    checks = []
    for name, cmd in TRUST_CHECKS:
        code, output = run(cmd, folder)
        checks.append(work_step.check(name, code == 0, output))
    return checks


def round_for(role, task):
    if role == "cards":
        cards = work_order.latest_round(task, "cards")
        return cards["round"] + 1 if cards else 1
    return work_order.current_round(task)


def run_step(task, role, settings, get_agent, run, folder, now=contract.now):
    """Runs the role on the task: (the new work order, the log line)."""
    name = work_order.agent_for(role, task, settings)
    round_ = round_for(role, task)
    cards = read_cards(task, folder) if role == "test" else None
    job = agents.Job(task=task["title"], role=role, round=round_, folder=folder,
                     prompt=work_prompts.prompt_for(role, task, round_, cards=cards, agent=name),
                     card=work_prompts.card_path(task, pathlib.Path(folder)) if role in TRUSTED_ROLES else None)
    result = get_agent(name).run(job)
    checks = trust(run, folder) if role in TRUSTED_ROLES and result.passed else []
    work, ok = work_step.record(task["work"], role=role, agent=name, result=result, trust=checks,
                                attempts=work_order.attempts(task, role), round_=round_, at=now())
    if ok and job.card:
        work_queue.built(pathlib.Path(folder), [job.card.name])   # so the queue lists it and reports IDLE
    step = work["steps"][-1]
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


def take_step(task, settings, *, get_agent, run, folder, act_on_decisions=False, allowed=lambda role: True,
              now=contract.now):
    """The task's next step, for every runner: (role, the new work order, the log line), or None when there is no
    step or `allowed(role)` says not now. When the role's tries ran out it is handed off and no agent runs."""
    role = work_order.next_step(task, settings, act_on_decisions=act_on_decisions)
    if role is None or not allowed(role):
        return None
    if work_order.out_of_tries(task, role):
        return (role, *hand_off(task, role))
    return (role, *run_step(task, role, settings, get_agent, run, folder, now))


def one_pass(planner, copies, own_copy, *, get_agent=agents.get, run_command=run_command, write_progress=planner_edit,
             log_path=LOG, folder=ROOT, act_on_decisions=False):
    """One pass over every task: returns the log lines of the steps it ran. Refuses (WritePathMissing) before any
    agent runs when Planner cannot take the write."""
    preflight(folder)
    tasks, settings = read_planner(planner, [*copies, own_copy])
    if settings["paused"]:
        return []
    live = [t for t in tasks if t.get("work") and not t.get("deleted") and not t.get("done")]
    waiting = sum(work_order.stage(t) == "waiting for Ben" for t in live)
    lines = []
    for task in live:
        role = None
        try:
            now_settings = work_cap.with_cap(settings, tasks, contract.now())   # this month's Claude tokens so far
            role = work_order.next_step(task, now_settings, act_on_decisions=act_on_decisions)   # named in an error line
            taken = take_step(task, now_settings, get_agent=get_agent, run=run_command, folder=folder,
                              act_on_decisions=act_on_decisions,
                              allowed=lambda r: not (r == "build" and waiting >= settings["waitingLimit"]))
            if taken is None:
                continue
            role, work, line = taken
            write_progress([{"call": "setWork", "args": [{"task": task["title"]}, work]}], pathlib.Path(planner),
                           pathlib.Path(own_copy))
            append_log(log_path, line)
            tasks = [{**t, "work": work} if t is task else t for t in tasks]   # so the next task's cap counts this step
            waiting += work_order.stage({**task, "work": work}) == "waiting for Ben"
            lines.append(line)
        except Exception as e:  # one task's failure is logged; the pass goes on to the next
            append_log(log_path, {"time": contract.now(), "task": task["title"], "role": role, "passed": False,
                                  "error": f"{type(e).__name__}: {e}"})
    return lines


def main(argv=None):
    p = argparse.ArgumentParser(description="Run Planner's work orders on the Mac.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--copy", type=pathlib.Path, help=f"the runner's own copy (default: the file ending {COPY_NAME} beside Ben's file)")
    p.add_argument("--copies", nargs="*", type=pathlib.Path, help="the other copies (default: every agent's copy beside it, by its Drive name too)")
    p.add_argument("--log", type=pathlib.Path, default=LOG, help="the runner log, one line per step")
    p.add_argument("--folder", type=pathlib.Path, default=ROOT, help="the checkout the agents build in")
    p.add_argument("--once", action="store_true", help="do one pass and stop")
    p.add_argument("--every", type=float, default=5, help="minutes between passes, without --once")
    args = p.parse_args(argv)
    own = args.copy or default_copy(args.planner)
    copies = default_copies(args.planner, own) if args.copies is None else args.copies
    try:
        preflight(args.folder)
    except WritePathMissing as e:
        print(f"work_runner: {e}", file=sys.stderr)
        return 2
    while True:
        try:
            for line in one_pass(args.planner, copies, own, log_path=args.log, folder=args.folder):
                print(json.dumps(line))
        except Exception as e:  # a half-written file, a Drive hiccup: say so and try again next pass
            if args.once:
                raise
            print(f"work_runner: the pass failed: {type(e).__name__}: {e}", file=sys.stderr)
        if args.once:
            return 0
        time.sleep(args.every * 60)


if __name__ == "__main__":
    sys.exit(main())
