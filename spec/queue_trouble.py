"""Tells Ben, with a notification on the Mac, when the build queue keeps failing, and when it works again. A single
failed pass is usually Google Drive part-way through saving a file, and the next pass puts it right, so it says nothing.
"""

import subprocess

AFTER = 3   # failed passes in a row before it says so: about ten minutes
TITLE = "Build queue"
SYNC = " Open Planner and press Sync."
SCRIPT = ("on run argv", "display notification (item 2 of argv) with title (item 1 of argv)", "end run")


def notify(text, run=subprocess.run):
    """Shows the notification; never raises, as the queue must carry on without it."""
    try:
        run(["/usr/bin/osascript", *[a for line in SCRIPT for a in ("-e", line)], TITLE, text], capture_output=True, timeout=20)
    except Exception:
        pass


class Trouble:
    """Counts the failed passes in a row."""

    def __init__(self, tell=notify):
        self.failed, self.tell = 0, tell

    def pass_failed(self, error):
        self.failed += 1
        if self.failed == AFTER:
            why = str(error) or type(error).__name__
            self.tell(f"Stuck: {why[:150]}." + (SYNC if "could not read" in why else ""))

    def pass_worked(self):
        if self.failed >= AFTER:
            self.tell("Working again.")
        self.failed = 0
