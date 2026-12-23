"""Ben's Planner file and the copies, merged: for each task the newest record wins (the later `updatedAt`).
On a tie (the same millisecond) Ben's record wins, here, in scripts/planner_edit.ts and in Planner
(spec/test_merge_ties.py). Decisions and the Agents settings are Ben's alone, written by the app on his button press, so whatever
a copy holds of them is dropped. Pure: it takes the files' data, not paths.
"""

import work_order


def merge_tasks(ben, copies):
    """Every task once, in Ben's order and then the copies', each the newest record of it."""
    newest = {}
    for data in [ben, *copies]:
        for task in data.get("tasks", []):
            have = newest.get(task["id"])
            if have is None or task.get("updatedAt", "") > have.get("updatedAt", ""):
                newest[task["id"]] = task
    bens = {t["id"]: t for t in ben.get("tasks", [])}
    merged = []
    for task_id, task in newest.items():
        task = {k: v for k, v in task.items() if k != "decisions"}
        if "decisions" in bens.get(task_id, {}):
            task["decisions"] = bens[task_id]["decisions"]
        merged.append(task)
    return merged


def agent_settings_of(ben):
    """The Agents settings from Ben's file, with the defaults filled in."""
    return work_order.agent_settings((ben.get("settings") or {}).get("agents"))


def merge(ben, copies):
    """(the merged tasks, Ben's Agents settings)."""
    return merge_tasks(ben, copies), agent_settings_of(ben)
