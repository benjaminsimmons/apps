"""The browser tests' port, 4175: free it of a preview server a finished run left behind, and wait for it otherwise.
Playwright starts `vite preview` on the port and stops it when the run ends; a run that is killed leaves the server
running, orphaned (its parent is launchd, process 1), and every later run then fails on the port. Only such an
orphan from an agent's checkout under .claude/worktrees/ is stopped; any other holder is waited for and named.
"""

import os, signal, subprocess, time
from typing import NamedTuple

PORT, PORT_WAIT, PORT_POLL = 4175, 600, 15   # the preview server's port; seconds to wait for it, and between looks
PORT_BUSY = "port 4175 is in use by another browser-test run"


class Holder(NamedTuple):
    pid: int
    ppid: int
    command: str


def port_free(port):
    import socket
    with socket.socket() as s:
        s.settimeout(1)
        return s.connect_ex(("127.0.0.1", port)) != 0


def holder(port):
    """The process listening on the port, or None."""
    pids = subprocess.run(["lsof", "-nP", f"-iTCP:{port}", "-sTCP:LISTEN", "-t"], capture_output=True, text=True).stdout.split()
    if not pids:
        return None
    out = subprocess.run(["ps", "-o", "ppid=,command=", "-p", pids[0]], capture_output=True, text=True).stdout.strip()
    ppid, _, command = out.partition(" ")
    return Holder(int(pids[0]), int(ppid or 0), command.strip()) if out else None


def left_behind(h):
    """A `vite preview` from an agent's checkout whose run is gone."""
    return h.ppid == 1 and "vite preview" in h.command and "/.claude/worktrees/" in h.command


def named(h):
    return f"process {h.pid} ({h.command[:160]})" if h else "a process that has since gone"


def wait_for_port(port=PORT, wait=PORT_WAIT, poll=PORT_POLL):
    """(True, what was done) once the port is free, first stopping a server left behind; else (False, who holds it)
    after looking every `poll` seconds for up to `wait` seconds."""
    note = ""
    for _ in range(max(1, int(wait // poll))):
        if port_free(port):
            return True, note
        h = holder(port)
        if h and left_behind(h):
            os.kill(h.pid, signal.SIGTERM)
            note = f"stopped a preview server left behind by an earlier run: {named(h)}"
            time.sleep(1)
            continue
        time.sleep(poll)
    if port_free(port):
        return True, note
    return False, f"{PORT_BUSY}: {named(holder(port))}"
