"""Which of Ben's Planner decisions still need acting on, and the one Job that wakes Claude for them.

Pure: it takes the merged tasks (work_runner.read_planner), not paths. The rules are the runner's own, from
work_order, so the watcher and the runner cannot disagree about what Ben decided:
- a dropped task (work_order.stage is "dropped") is acted on for its drop alone;
- otherwise, for each document round Ben decided on, his latest decision on it (work_order.decision_on), and an
  approval only while it holds (work_order.counts). A decision on a document found nowhere is not acted on.
The runner acts on every answer to cards and to a build review itself (it fixes, builds or releases, with every check),
so those never wake Claude here: on 2026-12-25 the watcher's Claude wrote a fix it was not allowed to commit, its run
was logged as passed, and the build stayed stuck ("Build queue: a build Ben sends back is fixed, checked and returned
to him without getting stuck").
Done and deleted tasks are left alone. Each decision has a stable key, so the watcher remembers what it acted on.

One change makes one Job, however many tasks it covers: Job.task is the exact title of the task Ben decided on
first, Job.round that decision's round, and the prompt lists every task and decision in the order he pressed them.
"""

import pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import agents  # noqa: E402
import work_order  # noqa: E402


RUNNER_ACTS_ON = ("cards", "build review")   # the documents whose answers spec/work_runner.py acts on


def key(task, d):
    """task id | document type | round | answer | fingerprint | when Ben pressed the button."""
    return "|".join([task["id"], d["documentType"], str(d["round"]), d["answer"], d.get("fingerprint", ""),
                     d.get("at", "")])


def decided(task):
    """Ben's decisions on the task that the runner's rules say stand."""
    decisions = task.get("decisions") or []
    if work_order.stage(task) == "dropped":
        return [d for d in decisions if d["answer"] == "drop"][-1:]
    standing = []
    for type_, round_ in dict.fromkeys((d["documentType"], d["round"]) for d in decisions):
        doc = work_order.document(task, type_, round_)
        d = work_order.decision_on(task, doc)
        if d and (d["answer"] != "approve" or work_order.counts(task, doc, d)):
            standing.append(d)
    return standing


def to_act_on(tasks):
    """[(key, task, decision)] for every standing decision, in the order Ben pressed the buttons."""
    found = [(key(t, d), t, d) for t in tasks if not t.get("deleted") and not t.get("done") for d in decided(t)
             if d["documentType"] not in RUNNER_ACTS_ON]
    return sorted(found, key=lambda f: f[2].get("at", ""))


def what_to_do(d):
    if d["answer"] == "drop":
        return "Ben dropped the task: stop all work on it, start nothing new for it, and leave what is built as it is."
    if d["answer"] == "send back":
        return (f"Ben sent it back: fix what his comments say, then send the corrected {d['documentType']} as a new "
                f"document, round {d['round'] + 1}. A sent document is never edited.")
    return f"Ben approved the {d['documentType']}: carry on to the task's next step."


def describe(task, d):
    lines = [f'## Task: "{task["title"]}" (id {task["id"]})',
             f"Document: {d['documentType']}, round {d['round']}", f"Answer: {d['answer']}"]
    for c in d.get("comments") or []:
        lines.append(f'- Comment on line {c["line"]} ("{c["text"]}"): {c["comment"]}')
    return "\n".join(lines + [f"What to do: {what_to_do(d)}"])


def prompt_for(found):
    return "\n\n".join(
        ["Ben has pressed a decision button in Planner. Act on each decision below, in order. Ben's Planner file is "
         "read only: write progress only to the runner's own copy, through scripts/planner_edit.ts."]
        + [describe(task, d) for _, task, d in found])


def job_for(found, folder):
    """One Job naming every decision: a fix when any is a send back, else a review. `folder` is the repository: a
    fix runs in the work order's own checkout under it (.claude/worktrees/<its branch>) when there is one, so it
    changes the task's branch and not the runner's checkout."""
    import work_branch
    _, first, first_decision = found[0]
    role = "fix" if any(d["answer"] == "send back" for _, _, d in found) else "review"
    checkout = pathlib.Path(folder) / ".claude" / "worktrees" / work_branch.branch_for(first)
    return agents.Job(task=first["title"], role=role, round=first_decision["round"], prompt=prompt_for(found),
                      folder=checkout if role == "fix" and checkout.is_dir() else folder)
