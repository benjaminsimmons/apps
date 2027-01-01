---
name: planner-workflow
description: >-
  Plan and build software with Claude, with Planner as the one place the work lives: agree a one-screen
  sprint plan, run it as a Focus plan, build each task as one review, keep each task's status, checks and
  screenshots on the task, and turn anything found along the way into a new task. Makes its Planner changes
  with planner-edit. Triggers: "plan the sprint", "start the sprint", "what's next", "where does this task
  stand", "run the sprint while I'm away".
---

# Plan and build with Claude through Planner

The person approves a batch of small tasks once. Claude builds them, records progress on each task,
and the person checks each finished task from what it shows. Planner is the record, not the conversation.

## The rules

- **Each task is one review**: small enough to describe in two lines and check on its own.
  Several tasks may share one branch and one release; each commit still names its task.
- **The Focus plan is the sprint.** Claude works only its tasks. For software work, start it with `addSprint`, so it
  shows on App Builder's Sprints page; for anything else, with `addPlan`, so it shows under Planner's Focus plans.
- **Anything else Claude finds becomes a new task**, fully written from what Claude already knows (what,
  where it was seen, the evidence, a suggested check), in a backlog list, never in the Focus plan.
  It is not investigated further, and Claude does not work on it.
- **Every Planner change goes through planner-edit.**

## The sprint plan fits on one screen

The Focus plan's name; the requirements in five lines at most; each task by its exact Planner title with
one "Done when" check a test, a command or a screenshot proves; what will be written to Planner; and only
the real choices, each with a default. Tasks already in Planner are named, never re-invented; a new task
is marked "new"; a task too big to review on its own is split. No design or file lists. Approving it moves the
tasks into the Focus plan in order, with each check in the task's "Done when" field, and the run starts.

## Running the sprint

- **Before each task, write down the task and the folders it will change**, and edit only inside them.
  Widening them is allowed and goes in the task's status.
- **Where the tool allows, a fresh agent builds each task**, told only that task. Before the commit a
  second fresh agent reads the diff against the "Done when" check; changes that do not serve it come out
  and become new tasks.
- **Each commit names its task** with a line `Planner task: <exact title>`.

## Status lives on the task

Add a dated line at the top of the task's notes at each stage, and set its branch field when it starts:
`Started:` (session and branch), `Built:` (each check and its result), `Released:` (the build, and where
the screenshots are), `Blocked:` (what it waits for). Screenshots: one before and one after, of the screen
the task changes, put on the task with planner-edit's `attachImage` call, so they show in its Task details. A task
with no screen records its check output instead. **After a break or a compaction, read the task first.**

## If your team tracks work elsewhere

Add a custom field named for that system, such as "Jira" or "DevOps" (Settings, "Custom fields"; Text,
or Link for a web address), and put the task's keys in it, for example the epic and the story.
Claude sets it with planner-edit like any other field. All the detail stays in Planner.

## Make it yours

Copy this file into your own skills folder and change what does not fit. Each Planner release brings
the latest version; compare it with your copy before replacing it.
