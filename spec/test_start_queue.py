"""start_queue: a queue already running in this checkout stops a second one; a queue in another checkout does not."""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import start_queue

MAIN, WORKTREE = pathlib.Path("/Users/b/dev/apps"), pathlib.Path("/Users/b/dev/apps/.claude/worktrees/run-2")


def rig(monkeypatch, running):
    started = []
    monkeypatch.setattr(start_queue, "queue_pids", lambda: list(running))
    monkeypatch.setattr(start_queue, "cwd_of", lambda pid: running[pid])
    monkeypatch.setattr(start_queue, "launch", lambda root: started.append(root) or 999)
    return started


def test_a_queue_in_another_checkout_does_not_stop_this_one(monkeypatch, capsys):
    started = rig(monkeypatch, {101: MAIN})
    assert start_queue.start(WORKTREE) == 0 and started == [WORKTREE]
    assert "Started the build queue" in capsys.readouterr().out


def test_a_second_queue_in_the_same_checkout_is_refused(monkeypatch, capsys):
    started = rig(monkeypatch, {101: MAIN, 202: WORKTREE})
    assert start_queue.start(WORKTREE) == 0 and started == []
    assert "already running in this checkout, process 202" in capsys.readouterr().out


def test_with_no_queue_anywhere_it_starts(monkeypatch):
    assert rig(monkeypatch, {}) == [] and start_queue.start(MAIN) == 0
