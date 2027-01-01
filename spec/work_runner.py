"""The Mac runner: takes work orders from Planner and runs each task's next step with the agent the Agents page names.

    python3 spec/work_runner.py --once --planner "<Ben's Planner file>" [--copy <runner's copy>] [--copies <file> ...]

Before anything runs, it checks that Planner has the action its progress is written with, and refuses to start
without it. Each pass reads Ben's file and the copies, merges them (newest record wins; decisions and the Agents
settings from Ben's file only), and does nothing while the Agents page is paused. Otherwise, for each open task with
a work order, it runs the next step (spec/work_take.py): no new build starts while `waitingLimit` tasks wait for
Ben, and a build sent back is fixed, checked, committed and reviewed again as the next round (act_on_decisions). Each work order runs in its own
checkout, on its own branch named for the task (spec/work_branch.py), and every card it names is built. A build or
fix is trusted only when the agent passed and every trust check passed. A step that passed is committed on the work
order's branch; nothing is pushed. The step goes to the runner's own copy through scripts/planner_edit.ts (prepare,
then write) and one line to the runner log. A task that fails is logged and the pass goes on.
"""

import argparse, pathlib, sys, time

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import agents  # noqa: E402
from agents import contract  # noqa: E402
import queue_trouble, work_branch, work_decisions, work_order  # noqa: E402
from agents import claude_limits  # noqa: E402
from work_files import (COPY_BACKUPS, COPY_NAME, PLANNER_EDIT, WritePathMissing, append_log, default_copies,  # noqa: E402,F401
                        default_copy, missing_actions, planner_edit, preflight, read_cards, read_json, read_planner, run_node)
from work_take import TRUSTED_ROLES, hand_off, round_for, run_command, run_step, take_step, trust  # noqa: E402,F401
from work_trust import TRUST_CHECKS  # noqa: E402,F401

ROOT = SPEC.parent
LOG = pathlib.Path.home() / "Library/Application Support/apps-runner/runner-log.jsonl"   # never inside the repo
utc_now = contract.now


def one_pass(planner, copies, own_copy, *, get_agent=agents.get, run_command=run_command, write_progress=planner_edit,
             log_path=LOG, folder=ROOT, act_on_decisions=False, workspace=None, commit=None, reset=None, keep=None,
             usage=None, summary=None):
    """One pass over every task: returns the log lines of the steps it ran, and puts into `summary` (a dict) how many
    work orders it saw, or that Planner is paused. Refuses (WritePathMissing) before any
    agent runs when Planner cannot take the write. `workspace(task)` gives the checkout a task's steps run in (by
    default `folder`), `commit(checkout, title, what)` commits a step that passed there, and `reset(checkout)` drops
    the edits of a step that failed or raised there, so a retry never starts on them. The runner's own folder is never
    reset."""
    preflight(folder)
    tasks, settings = read_planner(planner, [*copies, own_copy])
    summary = {} if summary is None else summary
    if settings["paused"]:
        summary["paused"] = True
        return []
    live = [t for t in tasks if t.get("work") and not t.get("deleted") and not t.get("done")]
    outside = not_development(read_json(planner), live)   # "Planner: Start work only on development tasks, ..."
    if outside:
        summary["not development"] = [t["title"] for t in outside]
        live = [t for t in live if t not in outside]
    emptied = [t for t in live if work_decisions.text_moved(t)]   # opened again; Planner has not put the text back yet
    if emptied:
        summary["documents not back yet"] = [t["title"] for t in emptied]
        live = [t for t in live if t not in emptied]
    out = [t for t in live if work_order.out_of_queue(t)]
    if out:
        summary["out of the queue"] = [t["title"] for t in out]
        live = [t for t in live if t not in out]
    summary["work orders"] = len(live)
    waiting = sum(work_order.stage(t) == "waiting for Ben" for t in live)
    lines = []
    for task in live:
        role, checkout = None, None
        try:
            if not still_wanted(planner, [*copies, own_copy], task["id"]):
                continue
            now_settings = claude_limits.with_limits(settings, time.time(), usage)   # Claude's 5-hour and weekly use
            role = work_order.next_step(task, now_settings, act_on_decisions=act_on_decisions)   # named in an error line
            checkout = workspace(task) if workspace else folder
            taken = take_step(task, now_settings, get_agent=get_agent, run=run_command, folder=checkout,
                              act_on_decisions=act_on_decisions,
                              allowed=lambda r: not (r == "build" and waiting >= settings["waitingLimit"]))
            if taken is None:
                waits = work_order.waits_for_claude(task, now_settings, act_on_decisions)
                told = work_order.told_to_wait(task, waits, contract.now()) if waits else \
                    work_order.told_stopped(task, now_settings, contract.now(), act_on_decisions) if role is None else None
                if told:   # so the task says why nothing happens, once
                    write_progress([{"call": "setWork", "args": [{"task": task["title"]}, told]}], pathlib.Path(planner),
                                   pathlib.Path(own_copy))
                    tasks = [{**t, "work": told} if t is task else t for t in tasks]
                continue
            role, work, line = taken
            if reset and workspace and not line["passed"]:
                if keep:   # the cards that built stay, so a failed multi-card build loses only the rest
                    keep(checkout, task["title"], line)
                reset(checkout)
            if commit and line["passed"]:
                sha = commit(checkout, task["title"], f"{role} by {line['agent']}, round {round_for(role, task)}")
                if sha:
                    line["commit"] = sha
            write_progress([{"call": "setWork", "args": [{"task": task["title"]}, work]}], pathlib.Path(planner),
                           pathlib.Path(own_copy))
            append_log(log_path, line)
            tasks = [{**t, "work": work} if t is task else t for t in tasks]   # so the next task's cap counts this step
            waiting += work_order.stage({**task, "work": work}) == "waiting for Ben"
            lines.append(line)
        except Exception as e:  # one task's failure is logged; the pass goes on to the next
            if reset and workspace and checkout is not None:
                reset(checkout)
            append_log(log_path, {"time": contract.now(), "task": task["title"], "role": role, "passed": False,
                                  "error": f"{type(e).__name__}: {e}"})
    return lines


def still_wanted(planner, copies, task_id):
    """False when, since the pass began, Ben paused the queue, or took the task out of it, ticked it or deleted it: a
    pass over several tasks lasts for hours."""
    tasks, settings = read_planner(planner, copies)
    task = next((t for t in tasks if t["id"] == task_id), None)
    return not settings["paused"] and task is not None and not task.get("done") and not task.get("deleted") \
        and not work_order.out_of_queue(task)


def not_development(ben, tasks):
    """The tasks outside the development areas Ben chose in Settings; none until he has chosen."""
    chosen = (ben.get("settings") or {}).get("devAreas")
    if chosen is None:
        return []
    areas = {l["id"]: l.get("areaId") for l in ben.get("lists", [])}
    return [t for t in tasks if areas.get(t.get("listId")) not in chosen]


def pass_line(now, summary, lines):
    """One plain line for each pass, for the LaunchAgent's log: when, how many work orders, and what ran."""
    seen = "paused" if summary.get("paused") else f"{summary.get('work orders', 0)} work orders"
    ran = "; ".join(f'{l["role"]} by {l.get("agent")} on "{l["task"]}" ({l.get("result", "passed" if l.get("passed") else "failed")})'
                    for l in lines)
    skipped = summary.get("not development") or []
    alone = f"; left alone, not in a development area: {', '.join(skipped)}" if skipped else ""
    out = summary.get("out of the queue") or []
    alone += f"; taken out of the queue: {', '.join(out)}" if out else ""
    waiting = summary.get("documents not back yet") or []
    alone += f"; waiting for Planner to put the documents back: {', '.join(waiting)}" if waiting else ""
    return f"{now} work_runner: {seen}, " + (f"ran {ran}" if ran else "nothing to run") + alone


def publish_reviews(planner, copy, folder):
    """Every work order waiting on Ben's build review, merged into integration so he can open it on the test site, and
    every one he has approved, released or ticked."""
    import work_release
    return work_release.review_waiting(planner, copy, folder)


def release_to_main(planner, copy, folder):
    """Integration released to main, when Ben has approved it and nothing holds it (spec/main_release.py)."""
    import main_release
    return main_release.release_approved(planner, copy, folder)


def main(argv=None):
    p = argparse.ArgumentParser(description="Run Planner's work orders on the Mac.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--copy", type=pathlib.Path, help=f"the runner's own copy (default: the file ending {COPY_NAME} beside Ben's file)")
    p.add_argument("--copies", nargs="*", type=pathlib.Path, help="the other copies (default: every agent's copy beside it, by its Drive name too)")
    p.add_argument("--log", type=pathlib.Path, default=LOG, help="the runner log, one line per step")
    p.add_argument("--folder", type=pathlib.Path, default=ROOT,
                   help="the repository: each work order builds in its own checkout of it, on its own branch")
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
    trouble = queue_trouble.Trouble()
    while True:
        try:
            summary = {}
            for line in publish_reviews(args.planner, own, args.folder):   # a build waiting on Ben goes onto the test site
                print(f"{contract.now()} work_runner: {line}", flush=True)
            for line in release_to_main(args.planner, own, args.folder):   # once Ben approves the release on Waiting for you
                if not line.endswith("not approved"):
                    print(f"{contract.now()} work_runner: {line}", flush=True)
            claude_limits.poll(now=time.time(), claude=agents.claude.find_claude())   # Claude's use, before a limit is near
            lines = one_pass(args.planner, copies, own, log_path=args.log, folder=args.folder, act_on_decisions=True,
                             workspace=lambda task: work_branch.checkout_for(task, args.folder),
                             commit=work_branch.commit, reset=work_branch.reset, keep=work_branch.keep_built, summary=summary)
            print(pass_line(contract.now(), summary, lines), flush=True)   # the step lines are in runner-log.jsonl
            trouble.pass_worked()
        except Exception as e:  # a half-written file, a Drive hiccup: say so and try again next pass
            if args.once:
                raise
            print(f"{contract.now()} work_runner: the pass failed: {type(e).__name__}: {e}", file=sys.stderr, flush=True)
            trouble.pass_failed(e)
        if args.once:
            return 0
        time.sleep(args.every * 60)


if __name__ == "__main__":
    sys.exit(main())
