"""Starts spec/run_queue.py as its own process, detached from the shell and the Claude session that ran this.

Run: python3 spec/start_queue.py   (does nothing if this checkout's queue is already running; output goes to spec/queue.log)

A queue running in another checkout, such as the main one while this is a worktree, does not stop this one: each
checkout has its own cards, queue file and status.
"""

import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent


def queue_pids():
    """Every running spec/run_queue.py on the Mac."""
    return [int(p) for p in subprocess.run(["pgrep", "-f", "spec/run_queue.py"], capture_output=True, text=True).stdout.split()]


def cwd_of(pid):
    """The process's working folder, which is the checkout it builds in; None if it has gone."""
    out = subprocess.run(["lsof", "-a", "-p", str(pid), "-d", "cwd", "-Fn"], capture_output=True, text=True).stdout
    return next((pathlib.Path(line[1:]) for line in out.splitlines() if line.startswith("n")), None)


def launch(root):
    log = open(root / "spec" / "queue.log", "a")
    return subprocess.Popen([sys.executable, "spec/run_queue.py"], cwd=root, stdout=log, stderr=subprocess.STDOUT,
                            stdin=subprocess.DEVNULL, start_new_session=True).pid


def start(root=ROOT):
    here = [p for p in queue_pids() if cwd_of(p) == pathlib.Path(root)]
    if here:
        print("The build queue is already running in this checkout, process", " ".join(map(str, here)))
        return 0
    print("Started the build queue, process", launch(pathlib.Path(root)))
    return 0


if __name__ == "__main__":
    sys.exit(start())
