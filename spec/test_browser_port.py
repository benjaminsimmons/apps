"""The browser tests' port: a preview server a finished run left behind is stopped; a busy port names its holder."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import browser_port

LEFT = browser_port.Holder(25281, 1, "node /Users/b/dev/apps/.claude/worktrees/work-exercise-x/node_modules/.bin/vite preview --port 4175 --strictPort")
LIVE = browser_port.Holder(40001, 39990, LEFT.command)                     # its Playwright run is still going
OTHER = browser_port.Holder(5150, 1, "python3 -m http.server 4175")


def rig(monkeypatch, holders):
    state = {"holders": list(holders), "killed": [], "slept": []}
    monkeypatch.setattr(browser_port, "port_free", lambda port: not state["holders"])
    monkeypatch.setattr(browser_port, "holder", lambda port: state["holders"][0] if state["holders"] else None)
    def kill(pid, sig):
        state["killed"].append(pid)
        state["holders"] = [h for h in state["holders"] if h.pid != pid]
    monkeypatch.setattr(browser_port.os, "kill", kill)
    monkeypatch.setattr(browser_port.time, "sleep", state["slept"].append)
    return state


def test_a_preview_server_a_finished_run_left_is_stopped_and_the_tests_run_at_once(monkeypatch):
    state = rig(monkeypatch, [LEFT])
    ok, note = browser_port.wait_for_port()
    assert ok and state["killed"] == [25281] and "stopped" in note and "25281" in note


def test_a_server_whose_playwright_run_is_still_going_is_left_alone_and_waited_for(monkeypatch):
    state = rig(monkeypatch, [LIVE])
    ok, note = browser_port.wait_for_port(wait=30, poll=15)
    assert not ok and state["killed"] == [] and state["slept"]


def test_a_busy_port_names_the_process_holding_it(monkeypatch):
    state = rig(monkeypatch, [OTHER])
    ok, note = browser_port.wait_for_port(wait=30, poll=15)
    assert not ok and state["killed"] == []
    assert note.startswith(browser_port.PORT_BUSY) and "5150" in note and "http.server" in note


def test_only_an_orphaned_vite_preview_from_an_agent_checkout_counts_as_left_behind():
    assert browser_port.left_behind(LEFT)
    assert not browser_port.left_behind(LIVE) and not browser_port.left_behind(OTHER)
    assert not browser_port.left_behind(browser_port.Holder(7, 1, "node /Users/b/dev/apps/node_modules/.bin/vite preview --port 4175"))
