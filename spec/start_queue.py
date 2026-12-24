"""Starts spec/run_queue.py as its own process, detached from the shell and the Claude session that ran this.

Run: python3 spec/start_queue.py   (does nothing if the queue is already running; output goes to spec/queue.log)
"""

import pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
running = subprocess.run(["pgrep", "-f", "spec/run_queue.py"], capture_output=True, text=True).stdout.split()
if running:
    print("The build queue is already running, process", " ".join(running))
    sys.exit(0)
log = open(ROOT / "spec" / "queue.log", "a")
p = subprocess.Popen([sys.executable, "spec/run_queue.py"], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT,
                     stdin=subprocess.DEVNULL, start_new_session=True)
print("Started the build queue, process", p.pid)
