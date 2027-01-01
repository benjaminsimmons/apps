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
    with pytest.raises(OSError, match="could not read planner.json: Google Drive is still saving it"):
        work_files.read_planner(path, [])
    assert len(calls) == work_files.READ_TRIES


def test_any_other_read_error_is_not_tried_again(tmp_path, monkeypatch):
    path = planner(tmp_path)
    calls, _ = flaky(monkeypatch, 1, errno.EACCES)
    with pytest.raises(OSError):
        work_files.read_planner(path, [])
    assert len(calls) == 1


def test_a_file_cut_short_is_read_again_and_works_once_it_is_whole(tmp_path, monkeypatch):
    """The Mac's copy of the Planner file stopped 4,000 bytes early on 2027-01-01 and every pass failed."""
    path = planner(tmp_path)
    whole = path.read_text()
    path.write_text(whole[:-20])
    monkeypatch.setattr(work_files.time, "sleep", lambda s: path.write_text(whole))
    assert work_files.read_planner(path, [])[0] == []


@pytest.mark.parametrize("keep", [20, 0])
def test_a_file_that_stays_cut_short_is_named_with_its_size(tmp_path, monkeypatch, keep):
    path = planner(tmp_path)
    path.write_text(path.read_text()[:keep])
    monkeypatch.setattr(work_files.time, "sleep", lambda s: None)
    with pytest.raises(work_files.UnreadableFile, match=rf"planner.json: the Mac's copy is cut short or damaged \({keep} bytes\)"):
        work_files.read_planner(path, [])


def test_a_write_waits_for_a_file_to_be_whole_before_it_starts(tmp_path, monkeypatch):
    path, own, slept = planner(tmp_path), tmp_path / "planner-claude.json", []
    whole = path.read_text()
    own.write_text(whole)
    path.write_text(whole[:-20])
    monkeypatch.setattr(work_files.time, "sleep", lambda s: slept.append(s) or (len(slept) == 5 and path.write_text(whole)))
    ran = []
    work_files.planner_edit([], path, own, run=lambda argv: ran.append(argv[3]) or (0, ""))
    assert slept == [work_files.WRITE_WAIT] * 5 and ran == ["prepare", "write"]
