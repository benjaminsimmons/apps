"""The Planner watcher: polls Ben's Planner file on the Mac for free, and wakes Claude only when a decision needs
acting on, so no Claude tokens go on checking. Answers to cards and build reviews are the runner's (work_runner.py),
which checks and commits what it does; this acts only on answers to any other document.

    python3 spec/planner_watch.py --planner "<Ben's Planner file>" [--state <file>] [--log <file>] [--every <seconds>] [--once]

Each poll compares the file's modified time and size with the state file. Unchanged: nothing more is done. Changed:
the bytes are hashed, and only a new hash has the file read with work_runner.read_planner (merged with the
agents' copies beside it, found by their Drive names too, where the runner writes the documents). Nothing wakes while the Agents page is
paused. With at least one decision not acted on before (planner_decisions.py), one `claude -p` run starts through
the agents contract, naming every decision; Job.task is the exact title of the task Ben decided on first. One line
goes to the runner log (work_runner.LOG): the Result's log plus the decision keys.

Never twice over: the decisions are saved as started before the run. A started decision whose run never finished
(the watcher was killed) is tried once more, then given up and logged as failed. A run that fails or raises is
logged as failed and remembered, so it is not run again; Ben pressing the button again is a new decision.
A lock file beside the state file stops a second watcher (a terminal and launchd at once).

On the Mac: run it in a terminal (`--every 60`), or under launchd with a LaunchAgent plist in ~/Library/LaunchAgents
whose ProgramArguments are python3, this file, --planner and the path of Ben's file in the Google Drive folder,
and --once, with StartInterval 60 (launchctl load the plist to start it).
"""

import argparse, contextlib, fcntl, hashlib, json, os, pathlib, sys, time

SPEC = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(SPEC))
import agents  # noqa: E402
from agents import contract  # noqa: E402
import planner_decisions, work_runner  # noqa: E402
from work_files import append_log  # noqa: E402

STATE = pathlib.Path.home() / "Library/Application Support/apps-runner/watch-state.json"   # never inside the repo
LOG = work_runner.LOG
MAX_TRIES = 2                  # a run that never finished is started at most this many times
KEEP_DAYS = 30                 # a handled decision gone from Ben's file is forgotten after this many days


class AlreadyWatching(RuntimeError):
    pass


@contextlib.contextmanager
def hold_lock(state_path):
    """Holds the lock file beside the state file for as long as the watcher runs."""
    lock_path = pathlib.Path(state_path).with_name(pathlib.Path(state_path).name + ".lock")
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with open(lock_path, "a") as lock:
        try:
            fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError:
            raise AlreadyWatching(f"another Planner watcher is already running (it holds {lock_path}); "
                                  "this one stops") from None
        yield


def read_bytes(path):
    return pathlib.Path(path).read_bytes()


def load_state(path):
    path = pathlib.Path(path)
    return json.loads(path.read_text()) if path.exists() else {"handled": {}}


def save_state(path, state):
    path = pathlib.Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + ".part")
    part.write_text(json.dumps(state, indent=1))
    os.replace(part, path)


def recent(handled, standing, now=None):
    """The handled decisions worth keeping: every one still in Ben's file, however old, so none is acted on twice,
    and the rest handled within KEEP_DAYS. The state file then stays small instead of growing for ever."""
    cutoff = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime((now or time.time()) - KEEP_DAYS * 86400))
    return {k: v for k, v in handled.items() if k in standing or v.get("at", "") >= cutoff}


def log_run(log_path, result, keys, error=None):
    append_log(log_path, {**result.log, "woken by": "planner_watch", "decisions": keys, **({"error": error} if error else {})})


def poll(planner, state_path=STATE, log_path=LOG, *, get_agent=agents.get, folder=work_runner.ROOT):
    """One poll: {"outcome": unchanged | same content | paused | nothing new | gave up | ran, "decisions": [keys]}."""
    state = load_state(state_path)
    stat, seen = os.stat(planner), state.get("file", {})
    if (seen.get("mtime"), seen.get("size")) == (stat.st_mtime_ns, stat.st_size):
        return {"outcome": "unchanged", "decisions": []}
    signature = {"mtime": stat.st_mtime_ns, "size": stat.st_size, "hash": hashlib.sha256(read_bytes(planner)).hexdigest()}
    if seen.get("hash") == signature["hash"]:
        return finish(state_path, state, signature, "same content")
    tasks, settings = work_runner.read_planner(planner)
    if settings["paused"]:
        return finish(state_path, state, signature, "paused")
    standing = planner_decisions.to_act_on(tasks)
    handled = state["handled"] = recent(state.get("handled", {}), {k for k, _, _ in standing})
    found = [f for f in standing if handled.get(f[0], {}).get("status") in (None, "started")]
    stuck = [f for f in found if handled.get(f[0], {}).get("attempts", 0) >= MAX_TRIES]
    todo = [f for f in found if f not in stuck]
    if stuck:
        keys = [k for k, _, _ in stuck]
        why = f"a run for these decisions started {MAX_TRIES} times and never finished: gave up"
        handled.update({k: {**handled[k], "status": "failed", "at": contract.now()} for k in keys})
        log_run(log_path, contract.failed("claude", planner_decisions.job_for(stuck, folder), why), keys, why)
    if not todo:
        return finish(state_path, state, signature, "gave up" if stuck else "nothing new")
    keys = [k for k, _, _ in todo]
    handled.update({k: {"status": "started", "attempts": handled.get(k, {}).get("attempts", 0) + 1,
                        "at": contract.now()} for k in keys})
    save_state(state_path, state)   # the file's signature is not saved yet, so a killed run is seen next poll
    job, error = planner_decisions.job_for(todo, folder), None
    try:
        result = get_agent("claude").run(job)
    except Exception as e:
        error = f"the Claude run raised {type(e).__name__}: {e}"
        result = contract.failed("claude", job, error)
    handled.update({k: {**handled[k], "status": "passed" if result.passed else "failed", "at": contract.now()}
                    for k in keys})
    outcome = finish(state_path, state, signature, "ran", keys)
    log_run(log_path, result, keys, error)
    return {**outcome, "passed": result.passed}


def finish(state_path, state, signature, outcome, keys=()):
    save_state(state_path, {**state, "file": signature})
    return {"outcome": outcome, "decisions": list(keys)}


def poll_line(now, outcome):
    """One plain line for each poll, for the LaunchAgent's log: when, what it found, and what it ran."""
    if outcome["outcome"] in ("unchanged", "same content", "paused"):
        found = {"unchanged": "file unchanged", "same content": "file touched, same content", "paused": "paused"}[outcome["outcome"]]
    else:
        found = f"{len(outcome.get('decisions', []))} decisions to act on"
    ran = {"ran": f"ran Claude ({'passed' if outcome.get('passed') else 'failed'})", "gave up": "gave up"}.get(outcome["outcome"], "nothing to run")
    return f"{now} planner_watch: {found}, {ran}"


def main(argv=None):
    p = argparse.ArgumentParser(description="Wake Claude when Ben's Planner file holds a decision to act on.")
    p.add_argument("--planner", required=True, type=pathlib.Path, help="Ben's Planner file (read only)")
    p.add_argument("--state", type=pathlib.Path, default=STATE, help=f"the watcher's state (default: {STATE})")
    p.add_argument("--log", type=pathlib.Path, default=LOG, help="the runner log, one line per Claude run")
    p.add_argument("--every", type=float, default=60, help="seconds between polls, without --once")
    p.add_argument("--folder", type=pathlib.Path, default=work_runner.ROOT,
                   help="the repository: a sent-back fix runs in the work order's own checkout of it")
    p.add_argument("--once", action="store_true", help="poll once and stop")
    args = p.parse_args(argv)
    try:
        with hold_lock(args.state):
            while True:
                try:
                    outcome = poll(args.planner, args.state, args.log, folder=args.folder)
                    print(poll_line(contract.now(), outcome), flush=True)
                except Exception as e:  # the started decisions are in the state, so nothing runs twice over
                    if args.once:
                        raise
                    print(f"{contract.now()} planner_watch: poll failed: {e}", file=sys.stderr, flush=True)
                if args.once:
                    return 0
                time.sleep(args.every)
    except AlreadyWatching as e:
        print(e, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
