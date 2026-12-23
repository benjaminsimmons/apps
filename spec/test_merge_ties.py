"""Planner and the build queue agree on merge ties: when Ben's file and a copy change one task at the same
millisecond, the runner's merge and scripts/planner_edit.ts pick the same record, Ben's, as Planner itself does."""

import json, pathlib, subprocess, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import work_merge  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
T = "2026-12-24T09:00:00.000Z"


def planner(title):
    return {"version": 1, "areas": [], "plans": [], "settings": {"extras": []},
            "lists": [{"id": "l1", "name": "Inbox", "areaId": None, "order": 0, "updatedAt": T}],
            "tasks": [{"id": "t1", "listId": "l1", "title": title, "notes": "", "done": False, "important": False,
                       "myDay": None, "due": None, "steps": [], "order": 0, "createdAt": T, "updatedAt": T}]}


def edit_tool_winner(ben, copy):
    out = subprocess.run(["node", "--experimental-strip-types", "--no-warnings", "scripts/planner_edit.ts", "show",
                          str(ben), str(copy)], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    return [t["title"] for lst in json.loads(out)["lists"] for t in lst["tasks"]]


def test_an_equal_time_gets_the_same_winner_from_the_runner_and_planner_edit(tmp_path):
    ben, copy = tmp_path / "planner.json", tmp_path / "planner-qwen.json"
    ben.write_text(json.dumps(planner("Ben's title")))
    copy.write_text(json.dumps(planner("Qwen's title")))
    runner = [t["title"] for t in work_merge.merge_tasks(json.loads(ben.read_text()), [json.loads(copy.read_text())])]
    assert runner == ["Ben's title"]
    assert edit_tool_winner(ben, copy) == runner
