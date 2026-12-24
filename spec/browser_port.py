"""The browser tests' port, 4175: free it of a preview server a finished run left behind, and wait for it otherwise.
Playwright starts `vite preview` on the port and stops it when the run ends; a run that is killed leaves the server
running, orphaned (its parent is launchd, process 1), and every later run then fails on the port. Restarting the
runner leaves it under an orphaned `npm run preview` instead, which counts the same. Only such a server from an agent's
checkout under .claude/worktrees/ is stopped, with that npm; any other holder is waited for and named.
"""

import contextlib, os, signal, subprocess, time
from typing import NamedTuple

PORT, PORT_WAIT, PORT_POLL = 4175, 600, 15   # the preview server's port; seconds to wait for it, and between looks
PORT_BUSY = "port 4175 is in use by another browser-test run"


class Holder(NamedTuple):
    pid: int
    ppid: int
    command: str
    parent: "Holder | None" = None   # the process that started it, when that is not launchd


def port_free(port):
    import socket
    with socket.socket() as s:
        s.settimeout(1)
        return s.connect_ex(("127.0.0.1", port)) != 0


def process(pid, parent=True):
    """The process `pid` as a Holder, with its parent read too unless it is launchd; None once it has gone."""
    out = subprocess.run(["ps", "-o", "ppid=,command=", "-p", str(pid)], capture_output=True, text=True).stdout.strip()
    if not out:
        return None
    ppid, _, command = out.partition(" ")
    ppid = int(ppid or 0)
    return Holder(int(pid), ppid, command.strip(), process(ppid, parent=False) if parent and ppid > 1 else None)


def holder(port):
    """The process listening on the port, or None."""
    pids = subprocess.run(["lsof", "-nP", f"-iTCP:{port}", "-sTCP:LISTEN", "-t"], capture_output=True, text=True).stdout.split()
    return process(pids[0]) if pids else None


def orphaned_npm(h):
    return h.parent is not None and h.parent.ppid == 1 and h.parent.command.startswith("npm run preview")


def left_behind(h):
    """A `vite preview` from an agent's checkout whose run is gone: it, or the npm that started it, is orphaned."""
    return (h.ppid == 1 or orphaned_npm(h)) and "vite preview" in h.command and "/.claude/worktrees/" in h.command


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
            for pid in [h.pid] + ([h.parent.pid] if orphaned_npm(h) else []):
                with contextlib.suppress(ProcessLookupError):   # the npm may end on its own once its server has
                    os.kill(pid, signal.SIGTERM)
            note = f"stopped a preview server left behind by an earlier run: {named(h)}"
            time.sleep(1)
            continue
        time.sleep(poll)
    if port_free(port):
        return True, note
    return False, f"{PORT_BUSY}: {named(holder(port))}"
