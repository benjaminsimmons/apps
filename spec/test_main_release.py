"""Tests for releasing integration to main once Ben approves it ("Build queue: work orders approved on the test site are
queued for release to main, with one approval for the release"): every command and Planner write faked. Never touches
the real main. Run: python3 -m pytest spec"""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import main_release

NOW = "2026-12-25T01:00:00Z"


def task(tid, *checks, done=True):
    return {"id": tid, "title": f"Task {tid}", "done": done, "work": {"checks": [{"name": n, "passed": True, "at": at, "output": "x"} for n, at in checks]}}


RELEASED = ("released", "2026-12-24T03:00:00Z")


def test_the_queue_is_every_task_released_on_integration_and_not_yet_on_main():
    tasks = [task("a", RELEASED), task("b", RELEASED, ("on main", "2026-12-24T04:00:00Z")), task("c"), {"id": "d", "title": "No work"}]
    assert [t["id"] for t in main_release.queued(tasks)] == ["a"]


def test_the_release_is_held_while_a_work_order_on_the_test_site_waits_for_review_or_was_sent_back():
    waiting = task("w", ("on the test site", "2026-12-24T02:00:00Z"), done=False)
    assert main_release.held([task("a", RELEASED), waiting]) == ["Task w"]
    assert main_release.held([task("a", RELEASED), task("x", ("on the test site", "y"), RELEASED)]) == []


def test_approval_counts_only_when_it_is_later_than_the_last_release_to_main():
    tasks = [task("b", RELEASED, ("on main", "2026-12-24T04:00:00Z"))]
    assert main_release.approved({"mainReleaseApprovedAt": "2026-12-24T05:00:00Z"}, tasks)
    assert not main_release.approved({"mainReleaseApprovedAt": "2026-12-24T03:30:00Z"}, tasks)
    assert not main_release.approved({}, tasks)


class Rig:
    def __init__(self, tasks, settings):
        self.tasks, self.settings, self.ran, self.writes = tasks, settings, [], []

    def run(self, argv, cwd):
        self.ran.append(" ".join(argv))
        return 0, ("https://github.com/o/r/pull/99\n" if argv[:3] == ["gh", "pr", "create"] else "ok")

    def release(self):
        return main_release.release(self.tasks, self.settings, repo=pathlib.Path("repo"), planner=pathlib.Path("ben.json"),
                                    copy=pathlib.Path("c.json"), run=self.run, now=lambda: NOW,
                                    write_progress=lambda calls, planner, copy: self.writes.append(calls))


APPROVED = {"mainReleaseApprovedAt": "2026-12-25T00:00:00Z"}


def test_an_approved_release_merges_integration_into_main_by_pull_request_and_marks_each_queued_task_on_main():
    rig = Rig([task("a", RELEASED), task("b", RELEASED)], APPROVED)
    said = rig.release()
    assert any(c.startswith("gh pr create --base main --head integration") for c in rig.ran)
    assert any(c.startswith("gh pr merge") for c in rig.ran) and not any("push" in c for c in rig.ran)
    calls = rig.writes[0]
    assert [c["args"][0] for c in calls] == ["a", "b"] and all(c["call"] == "setWork" for c in calls)
    check = calls[0]["args"][1]["checks"][-1]
    assert check["name"] == "on main" and check["passed"] and "pull/99" in check["output"] and check["at"] == NOW
    assert said[-1].startswith("released to main: 2 tasks")


def test_nothing_runs_without_approval_with_nothing_queued_or_while_held():
    for tasks, settings in (([task("a", RELEASED)], {}), ([task("b")], APPROVED),
                            ([task("a", RELEASED), task("w", ("on the test site", "y"), done=False)], APPROVED)):
        rig = Rig(tasks, settings)
        said = rig.release()
        assert rig.ran == [] and rig.writes == []
    assert "held" in said[-1] and "Task w" in said[-1]
