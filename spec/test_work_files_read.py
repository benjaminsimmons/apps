"""Reading Planner's files while Google Drive is saving them: Resource deadlock avoided is tried again."""

import errno, json, pathlib, sys

import pytest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_files


def flaky(monkeypatch, failures, err=errno.EDEADLK):
    calls, slept = [], []
    real = pathlib.Path.read_text
    def read_text(self, *a, **k):
        calls.append(self.name)
        if len(calls) <= failures:
            raise OSError(err, "Resource deadlock avoided")
        return real(self, *a, **k)
    monkeypatch.setattr(pathlib.Path, "read_text", read_text)
    monkeypatch.setattr(work_files.time, "sleep", slept.append)
    return calls, slept


def planner(tmp_path):
    path = tmp_path / "planner.json"
    path.write_text(json.dumps({"version": 1, "lists": [], "tasks": [], "areas": [], "plans": [], "settings": {}}))
    return path


def test_a_read_that_hits_resource_deadlock_once_is_tried_again_and_works(tmp_path, monkeypatch):
    path = planner(tmp_path)
    calls, slept = flaky(monkeypatch, 1)
    tasks, _ = work_files.read_planner(path, [])
    assert tasks == [] and calls == ["planner.json", "planner.json"] and len(slept) == 1


def test_a_read_that_keeps_hitting_it_fails_after_its_tries(tmp_path, monkeypatch):
    path = planner(tmp_path)
    calls, _ = flaky(monkeypatch, 99)
    with pytest.raises(OSError):
        work_files.read_planner(path, [])
    assert len(calls) == work_files.READ_TRIES


def test_any_other_read_error_is_not_tried_again(tmp_path, monkeypatch):
    path = planner(tmp_path)
    calls, _ = flaky(monkeypatch, 1, errno.EACCES)
    with pytest.raises(OSError):
        work_files.read_planner(path, [])
    assert len(calls) == 1
