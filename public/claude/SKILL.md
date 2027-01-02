---
name: planner-edit
description: >-
  Change a person's Planner (the to-do app) for them while they keep using it: add, edit, finish,
  move or order tasks, lists, areas, custom fields and Focus plans. Works through Claude's own copy of their file,
  planner-claude.json, with Planner's own code, so Planner merges the change in and nothing of theirs
  is written over. Settings, task layouts and saved searches are proposed for the person to accept. Use when the person asks Claude to work in their Planner. Triggers: "add to my
  planner", "update my planner", "tick it off in Planner", "plan this in Planner", "move the task".
---

# Change Planner through Claude's own copy

Planner keeps the person's lists in one file. Claude never writes that file. Claude writes its own
copy beside it, `planner-claude.json`, and Planner merges that copy in on load, about once a minute,
and when the person presses Sync, the newest change to each task winning.

## Before the first change

- The person presses **Let Claude edit** in Planner's Settings. Planner makes Claude's copy. Never
  make, delete, rename or replace that file yourself: in Google Drive, Planner can only see a file it
  made. If it is missing, ask the person to press Let Claude edit.
- Get the tool, `planner-edit.mjs`, from the page for AI assistants in Planner (it matches the
  person's version of Planner), and run it with Node 22 or later.

## Where the files are

| Planner saves to | The person's file | Claude's copy | Read the person's file | Write Claude's copy |
|---|---|---|---|---|
| A folder | `planner.json` | `planner-claude.json` | from the folder | in the folder |
| Google Drive | `<their address>-planner.json` (`test-` in front on the test version) | the same name ending `-planner-claude.json` | through Claude's Google Drive connector, so it is the latest version | in the Google Drive for desktop folder on this computer |
| Google Drive, and Claude is in a cloud session | `<their address>-planner.json` | `planner-cloud.json`, at the top of the person's private GitHub repository | through Claude's Google Drive connector | in a clone of that repository, then commit and push to its default branch |

In Google Drive the connector cannot change a file it did not make, so on a computer the write always goes
through Google Drive for desktop, which uploads it within about a minute.

A cloud session needs no Let Claude edit: the tool's first write makes `planner-cloud.json`. Planner reads it once the
person has entered the repository and a read-only token under **Claude in the cloud** in Settings. The file holds all
their tasks and notes, so the repository must be private. Never ask them to give you the token.

## Making a change

1. **Read the person's file**: in Drive, download it with the connector and note its
   `modifiedTime` from the file's details. In a folder, read it there.
2. **Write the calls** (below) to `calls.json` in a scratch folder.
3. **Prepare**: `node planner-edit.mjs prepare <their file> <Claude's copy> calls.json draft.json`,
   adding `--yours-time <modifiedTime>` in Drive. Check the draft with `node planner-edit.mjs show draft.json`.
4. **Write**: `node planner-edit.mjs write draft.json <Claude's copy> --backup-dir <scratch folder>/backups`,
   adding `--yours-time <the modifiedTime now>` in Drive (look it up again). If the person's file
   changed since step 1, the tool refuses: start again at step 1. It keeps the last ten backups of
   Claude's copy.
5. Tell the person to press **Sync** in Planner if it is open.

## Calls

A call is `{"call": "<action>", "args": [...]}`; they run in order, and if one fails nothing is
written. Name things instead of using ids: `{"list": "Home"}`, `{"task": "<exact title>"}`,
`{"area": "Work"}`, `{"plan": "<name>"}`, `{"field": "<name>"}`. A task's title must be unique among its open tasks.

| Do | Call |
|---|---|
| Add a list | `addList`, `["<name>"]` |
| Add a task | `addTask`, `["list", {"list": "<list>"}, "<title>"]` |
| Notes, priority (high, medium, low), size (H, M, L), due date | `save`, `[{"task": "<title>"}, {"notes": "...", "priority": "high", "estimate": "M", "due": "2027-01-31"}]` |
| Move to another list | `save`, `[{"task": "<title>"}, {"listId": {"list": "<list>"}}]` |
| Fill in the person's custom fields, by field name (`null` takes a value off) | `save`, `[{"task": "<title>"}, {"custom": {"Supplier": "Acme", "Cost": 12.5, "Approved": true}}]` |
| Add a custom field (`text`, `number`, `date`, `choice`, `check`, `link`, a web address (http, https or claude://), or `attachment`, files kept in a folder for each task, which only the person can add in Task details; options for `choice` only). It stays hidden on lists that use a task layout until the person adds it under "Task layouts" in Settings: tell them so | `addField`, `["<name>", "choice", ["<option>", "<option>"]]` |
| Ask the person to approve a plan or check a build (it shows on App Builder's Waiting for you page; `null` takes it off) | `save`, `[{"task": "<title>"}, {"waiting": "plan"}]` (`plan` or `build`). When they answer, it is gone; Ask for changes adds a dated "Changes asked for" line to the notes |
| Give one task a layout of its own, in place of its list's (`null` goes back to the list's) | `save`, `[{"task": "<title>"}, {"layoutId": {"layout": "<name>"}}]` |
| One change to several tasks at once, in one save | `editTasks`, `[[{"task": "<title>"}, {"task": "<title>"}], {"priority": "high"}]` (any change `save` takes, such as `{"due": "2027-01-31"}` or `{"focusId": {"plan": "<name>"}}`) |
| Finish, or unfinish | `toggle`, `[{"task": "<title>"}]` |
| Star | `important`, `[{"task": "<title>"}]` |
| Show a screenshot on a task, such as before and after a fix (a PNG or JPEG; the tool shrinks it to fit 80 KB, or the call fails). It shows in Task details after Sync; the person can add their own with Add image | `attachImage`, `[{"task": "<title>"}, "<path to png or jpg>", "<caption>"]` |
| Take an image off a task, by its id from the task's attachments in the file (the person can press Remove under it in Task details instead) | `removeImage`, `[{"task": "<title>"}, "<image id>"]` |
| Steps | `addSteps`, `[{"task": "<title>"}, ["first step", "second step"]]` |
| One step, tick a step, or put the steps in order | `addStep`, `[{"task": "<title>"}, "<step>"]`; `toggleStep`, `[{"task": "<title>"}, "<step id>"]`; `orderSteps`, `[{"task": "<title>"}, ["<step id>", ...]]` (step ids from `show`) |
| Put a task in My Day, or take it out | `myDay`, `[{"task": "<title>"}]` |
| Finish, or move, several tasks at once | `completeTasks`, `[[{"task": "<title>"}, ...]]`; `moveTasks`, `[[{"task": "<title>"}, ...], {"list": "<list>"}]` |
| Rename a list, or put it in an area (`null` takes it out) | `renameList`, `[{"list": "<list>"}, "<new name>"]`; `listArea`, `[{"list": "<list>"}, {"area": "<area>"}]` |
| Add or rename an area, or archive it (`false` brings it back) | `addArea`, `["<name>"]`; `renameArea`, `[{"area": "<area>"}, "<new name>"]`; `areaArchived`, `[{"area": "<area>"}, true]` |
| Rename a custom field, or change a choice field's options | `editField`, `[{"field": "<name>"}, {"name": "<new name>", "options": ["a", "b"]}]` |
| Give a list a task layout (`null` takes it off) | `setListLayout`, `[{"list": "<list>"}, {"layout": "<layout>"}]` |
| Hand in a document for the person to approve or send back, as an agent (`claude`, `gemini` or `qwen`) | `submitDocument`, `[{"task": "<title>"}, "cards", "<the document>", "claude"]`; the types are `plan`, `cards`, `walkthrough`, `build review` and `result`. One over its word limit or without its headings is refused, saying why: a brief (`cards`) starts `# Brief`, has Done when and at most 1,000 words; a walkthrough has What to open, What to do and What you should see (300); a plan has What will be done (1,200); a result has Done, Verified, Not done and Needs your call (600); a build review at most 700. Write a build review in Markdown with the headings Summary, Recommendation, Check before you answer, What was built and Details, so its page can lay it out; once the person has sent a round back, put two more first: What you asked for (a bullet for each point, starting `Done:` or `Not done:`) and What changed (one sentence) |
| Write a runner's work order on a task: the whole order, with the steps already there unchanged; steps and sent documents are only ever added to. The runner leaves alone a work order on a task outside the person's development areas (App Builder's Settings, Coding with AI) | `setWork`, `[{"task": "<title>"}, {"roles": {...}, "steps": [...], "checks": [...], "cost": {...}, "documents": [...]}]` (read the current order from the task's `work` in the person's file and Claude's copy, as `show` leaves it out, and add to it; keep a document with `moved` and an empty body exactly as it is: its text is in the file ending `planner-finished-work-<task id>.json`, which Claude never writes; a failed check named `stopped` means the work waits for the person, and a `triedAgainAt` or `queue` sent here is ignored: `queue.out` true means the person took the task out of the build queue, so the runner leaves it alone) |
| Order a list | `order`, `[{"list": "<list>"}, [{"task": "<title>"}, ...]]`, naming every open task in the list once |
| Sort a list, or go back to the person's own order | `listSort`, `[{"list": "<list>"}, "due"]` (`due`, `importance`, `title`, `added`, `priority`, `focus`, or `custom:<field id>` (the id `show` lists) for a text, number, date, drop-down or check box field; `null` for their own order). Add `true` as a third item to reverse it, as in `[{"list": "<list>"}, "priority", true]`; tasks with no value stay last. While a list is sorted, `order` changes nothing they can see |
| Give a list a colour, or take it off | `listColour`, `[{"list": "<list>"}, "green"]` (`blue`, `green`, `amber`, `red`, `purple`, `teal` or `pink`; `null` for none) |
| Show a list as a grid, or as the usual list | `listShow`, `[{"list": "<list>"}, "grid"]` (`grid` or `list`) |
| A Focus plan, and a task in it | `addPlan`, `["<name>", "<goal>", "<start>", "<end>"]`; then `save`, `[{"task": "<title>"}, {"focusId": {"plan": "<name>"}}]` |
| A sprint, which shows in App Builder and not in Planner | `addSprint`, `["<name>", "<goal>", "<start>", "<end>"]`; the other Focus plan calls work on it too |
| Rename a Focus plan, or change its goal | `planDetails`, `[{"plan": "<name>"}, "<new name>", "<goal>"]` (give both, the same as before for the one that stays) |
| Change a Focus plan's dates | `planDates`, `[{"plan": "<name>"}, "<start>", "<end>"]`, dates as `2027-01-31` |
| Finish a Focus plan | `finishPlan`, `[{"plan": "<name>"}]`; its open tasks leave the plan and keep their lists |
| Open a finished Focus plan again | `reopenPlan`, `[{"plan": "<name>"}]`; tasks that left it when it finished stay out |
| Propose a change to a setting, for the person to accept | `propose`, `[{"kind": "setting", "setting": "extras", "value": true}, "<why, in a sentence>"]` (`extras` and `moveButtons` take `true` or `false`; `repo` takes `"owner/name"`, or `""` to stop linking) |
| Propose a new task layout, or a change to one | `propose`, `[{"kind": "layout", "name": "<name>", "fields": ["notes", "due", "steps"], "layoutId": {"layout": "<name>"}}, "<why>"]`; leave out `layoutId` for a new one. Fields are `list`, `due`, `remind`, `repeat`, `notes`, `doneWhen`, `priority`, `focus`, `size`, `tokens`, `code`, `steps`, or `custom:<field id>`, in the order the form shows them |
| Propose a saved search, or a change to one | `propose`, `[{"kind": "search", "name": "<name>", "done": "open", "groups": [[{"id": "c1", "field": "due", "to": "2027-01-31"}]], "searchId": {"search": "<name>"}}, "<why>"]`; leave out `searchId` for a new one. `done` is `open`, `done` or `all`; the conditions are those of the file's schema |

`node planner-edit.mjs show <their file> <Claude's copy>` lists the custom fields, areas, lists, open tasks, plans (`sprint` is true for one that shows in App Builder),
settings, task layouts, saved searches and the proposals still waiting.

## Settings, task layouts and saved searches are proposed

Planner keeps the person's settings and task layouts as their own: changing them in Claude's copy changes
nothing. Propose the change with `propose` instead. It shows in Planner's Settings under **Proposed
changes**, in plain words with your reason, and nothing changes until the person presses **Accept** (or
**Dismiss**). A proposal that could not be made, such as a layout with no name, fails the call. Tell the person
to open Settings to accept it. A proposal marked `"by": "gemini"` came from Gemini, on Planner's Change in bulk page:
it is the person's to accept or dismiss, the same as yours.

## Rules

- Never write the person's file, and never delete or replace Claude's copy.
- Change only what the person asked for. Never delete a list, an area or a custom field, or restore a backup,
  unless they ask for exactly that.
- Finished tasks are ticked, not deleted.
- Never call `acceptProposal` or `dismissProposal`: accepting is the person's choice.
Left to the person or the app, never called from here: `remove`, `move`, `moveStep`, `deleteStep`, `orderImportant`, `deleteTasks`, `deletePlan`, `deleteList`, `duplicateList`, `orderLists`, `addLayout`, `editLayout`, `deleteLayout`, `deleteArea`, `orderAreas`, `extras`, `moveButtons`, `repo`, `importRows`, `restore`, `bulk`, `undoBulk`, `deleteField`, `orderFields`, `addSearch`, `editSearch`, `deleteSearch`, `acceptProposal`, `dismissProposal`, `approve`, `askForChanges`, `decide`, `geminiReview`, `startWork`, `tryAgain`, `takeOut`, `setRoleAgents`, `claudeRunningLow`, `pauseWork`, `waitingLimit`, `claudeUsageLimit`, `claudeDayAllowance`, `approveMainRelease` and `codingWithAi`, `devAreas`, `pickTask`, `pickSearch`. Deleting, ordering, restoring and settings are the person's; approving a "Waiting for you" task, deciding on a work order, starting work, Take out of the queue and Try again on stopped work are pressed in App Builder; task layouts and saved searches are proposed with `propose`.
