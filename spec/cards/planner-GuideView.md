# planner GuideView.tsx

**File:** `src/planner/GuideView.tsx`
**Tests:** `tests/planner-GuideView.test.tsx`
**Depends on:** none

## Purpose
The Planner user guide, inside the app. Written for someone who is not technical and has used a to-do app
such as Microsoft To Do, or just paper lists. Short sentences, everyday words, no jargon.

## Interface
```ts
import type { JSX } from 'react'

export const GUIDE_SECTIONS: string[]

export function GuideView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Planner user guide` and a `<p>` reading `Planner keeps your to-do lists on your phone or computer. It is free, needs no account, and works without the internet.`
- **sections**: `GUIDE_SECTIONS` is, in order: `Getting started`, `My Day`, `Important and Planned`, `Lists`, `Steps, due dates and notes`, `Task layouts`, `Change in bulk`, `Reminders`, `Repeating tasks`, `Moving from Microsoft To Do`, `Backups and other devices`, `Planning extras`, `Using Planner with Claude`. Each is an `<h2>` followed by its paragraphs.
- **content**: the text is exactly this, in `GUIDE` (an array of `{ heading: string; paragraphs: string[] }`, not exported), and the page renders each section as an `<h2>` followed by one `<p>` per paragraph. `GUIDE_SECTIONS` is `GUIDE.map((s) => s.heading)`.
  Getting started:
    - Open Planner and type a task in the "Add a task" box at the top of the page, then press "Add" (or Enter on a keyboard). A task added in My Day goes into the first list in the menu, due today, so it shows in My Day too.
    - On a phone, the menu is behind the menu button at the top left: tap it to see My Day, your lists and the other pages. On a computer the menu is always on the left. If a list's name is cut short, drag the menu's right edge to make it wider, or click the edge and use the left and right arrow keys; Home puts it back to its usual width.
    - When a task is done, tap the circle beside it. It moves down to "Completed".
    - To use Planner like an app, press "Install" at the foot of any page for the steps on iPhone, Android and computers.
    - Each person uses Planner on their own phone or computer, with their own lists. Nobody else sees them.
    - To find a task, type a word in the "Search tasks" box at the top and press Enter.
    - Summary, in the menu, shows at a glance what is in My Day, what is overdue and how much is left in each list. With planning extras on, it also lists every Focus plan that is not finished.
  My Day:
    - My Day shows every task due today, from all your lists. To put a task in My Day, press "Add tasks from your lists" there, find it with the search box or "Show", and press "Add to My Day". That makes it due today, in place of any due date it had.
    - Tomorrow, My Day shows tomorrow's tasks. A task you did not finish stays in its list and shows as overdue there and in Summary.
  Important and Planned:
    - Tap the star (☆) at the right of a task to mark it important. Tasks you star appear under "Important" in the menu. To put them in your own order there, drag them. Their order in their own lists does not change.
    - "Planned" shows every task still to do that has a due date, soonest first. "Show" narrows it to overdue tasks, today, tomorrow, this week or later. "Group by" puts the tasks under a heading for each list, or for each Focus plan when the planning extras are on. Both choices are kept on this device.
  Lists:
    - To make a list, type its name in the "New list" box in the menu and press "Add list". The number beside a list is how many tasks are still to do. Lists show in the order they were made: to change it, drag a list up or down in the menu and drop it on the one whose place it should take.
    - To rename or delete a list, open it and tap "List options" under its name. Deleting a list deletes its tasks too.
    - To put a list in your own order, drag a task onto the one whose place it should take. The order is kept. You can also drag a task onto a list in the menu to move it to that list.
    - To sort a list, open "List options" and choose under "Sort by": due date, importance (starred first, then high, medium and low priority), title, date added (newest first), any of your text, number, date, drop-down or check box fields, and, with the planning extras on, priority or Focus plan (plans by start date). Tasks with nothing in that field come last. Switch on "Reverse order" to run the sort the other way; tasks with nothing still come last. Your own order is kept: choose "My order" to go back to it. While a list is sorted, you cannot drag its tasks or use the move up and down buttons.
    - To change several tasks together, open "List options" and press "Select tasks". Tick the tasks, then press "Complete", "Add to My Day" (they become due today), choose a list and press "Move", or press "Delete". With the planning extras on you can also choose a priority and press "Set priority", or choose a Focus plan and press "Add to plan". Tasks already done are not shown there. The list's filters stay on while you select, so "Select all" ticks only the tasks they show: filter first, then select.
  Steps, due dates and notes:
    - Tap a task's name to open its details. There you can change its name, move it to another list, and add a due date or notes. To take a date or reminder off, press "Clear" beside it. Your changes are saved when you press "Close", or open another task or page. To throw them away instead, press "Cancel changes", which shows once you have changed something. To delete a task, open it, press "Delete task", then "Yes, delete this task".
    - Steps break a task into smaller parts. Type a step in the "Add a step" box and press "Add step". Steps are saved straight away, so "Cancel changes" does not undo them.
    - With your own Gemini key in Settings, press "Suggest steps with Gemini" in a task's details to have steps written for you. If the task already has steps, Gemini adds new ones rather than repeating them. Google is sent the task's name, its list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps. Tick "Use the whole list" first to send the names and steps of the other tasks still to do in that list too, so the steps fit with them. Delete any step you do not want. To change the order of the steps, drag one onto another. If "Show move up and down buttons" is ticked in Settings, you can use the arrows beside a step instead.
    - With your own Gemini key in Settings, press "Write notes and steps with Gemini" in a task's details to have notes and steps written from the task's name. Google is sent the same details as for "Suggest steps with Gemini". Gemini's notes and steps are shown first, and nothing changes until you press "Add these notes and steps": the notes go after the task's own notes and are saved straight away, and the steps go after its steps. Press "Discard" to keep the task as it was.
    - With your own Gemini key in Settings, press "Draft a spec card with Gemini" in a task's details to have Gemini draft a spec card for the task, in the shape the apps' cards use, from the same details. You see the card first; press "Add to the notes" to put it at the end of the task's notes under "## Spec card", where you can edit it, or "Discard".
  Task layouts:
    - Some lists need dates and reminders and others do not. In Settings, under "Task layouts", make a layout, such as "Checklist", and tick the fields it shows, such as Notes and Steps.
    - To use a layout for a list, open the list, open "List options" and choose it under "Task layout". Its tasks then open with only those fields. To see another layout for one task, change "Layout" at the top of its details.
    - Hiding a field never loses what is in it: switch to "All fields" and it is still there.
  Change in bulk:
    - With your own Gemini key in Settings, open "Change in bulk" in the menu and say what should change across your lists, such as "merge the Old list into Home" or "delete every done task older than a month", then press "Ask Gemini". Gemini can read and change every field of a task, including its notes, priority, Focus plan, size and custom fields, and can put a list in an area.
    - Gemini only suggests. Planner lists each change in plain words with a tick box. Deletions start unticked, so nothing is deleted unless you tick it. Untick anything you do not want, then press "Make these changes".
    - Changed your mind? Press "Undo" straight after, and everything that bulk change did is put back. Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders.
  Reminders:
    - Planner cannot ring or alert you by itself. Your own calendar does that.
    - To get an alert: open the task, choose a time under "Reminder", then press "Download reminder". Open the file that downloads and choose to add it to your calendar. Your calendar will alert you at that time.
  Repeating tasks:
    - To make a task come back, choose how often under "Repeat" beside the "Add a task" box as you add it. For a task you already have, open it, choose how often under "Repeat" (for example Every week), and press "Close".
    - For anything else, choose "Custom" under "Repeat" in the task's details: a number, then Days, Weeks, Months or Years. For Weeks you can tick the days too, such as every 2 weeks on Monday, Wednesday and Friday.
    - When you tick it off, the next one appears straight away in its list, with its next due date. It shows in My Day on the day it is due.
  Moving from Microsoft To Do:
    - Planner cannot open Microsoft To Do itself. The simplest way is to copy your tasks from Microsoft To Do, then in Planner open "Import and export" from the menu, paste them into the "Tasks to import" box, one task per line, and press the "Import" button.
    - If you use Claude with the Claude in Chrome extension, you can instead press "Ask Claude to import from Microsoft To Do" on the same page, and Claude will do the copying for you.
  Backups and other devices:
    - Your tasks are kept on this device unless you choose a folder or Google Drive in Settings. That choice is for all the apps. To keep a spare copy, open "Import and export" and press "Download backup" now and then.
    - To use Planner on your phone and your computers, choose "Use Google Drive" in Settings on each, and sign in with the same Google account. On computers you can instead keep your tasks in a folder that OneDrive, Dropbox or Google Drive for desktop copies: choose "Use a folder" in Settings once. Planner remembers it; if the browser needs your OK again, press Open the folder in the notice at the top. If you changed the same task in both places, the latest change is kept.
    - To let Claude work in your lists at the same time as you, press "Let Claude edit" in Settings (when your tasks are in a folder or Google Drive). Claude never changes your own file: it keeps its own copy beside it, and Planner merges Claude's changes in within a minute, or when you press Refresh.
    - The foot of every page shows the app's version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.
  Planning extras:
    - For bigger plans, open Settings and tick "Show areas, priorities and Focus plans".
    - Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low), or set it straight from the task's row on a list page with the Priority drop-down under its title, and a size: H for more than four hours, M for one to four hours, L for under an hour.
    - A Focus plan is a goal with an end date, and the tasks for it. Start one from "Focus plans" in the menu, then add a task to it by choosing the plan under "Focus plan" in the task's details, or by dragging the task from its list onto the plan at the top of the menu. The Focus plans page shows every plan you have not finished, each with what is done and the work left. To change a plan's dates, press "Change dates" on that page. The top of the menu shows a plan with its days left, or the day it starts, and a box to choose any plan you have not finished. A task in a plan shows the plan's name at the bottom right of its row.
    - If you use Claude for work, a task's details also have "Tokens (estimate)" and "Tokens (actual)", for how much of Claude's work the task should take and did take. Type them as 200k or 1.5M. Each task page then shows "Open work" just under the "Add a task" box: the sizes and tokens of the tasks still to do. Each Focus plan shows "Work left".
  Using Planner with Claude:
    - This is optional: you do not need it to use Planner. Claude is an AI assistant, and Claude in Chrome is an extension for the Chrome browser that lets Claude use web pages for you.
    - With it, you can ask Claude to add tasks it finds in your email. The "For AI assistants" page in the menu tells Claude how. Claude only does what you ask, using the same buttons you use.
    - When Claude or another app changes your saved file, Planner shows the change within a minute, or as soon as you come back to the page. To see it straight away, press "Refresh" at the top: it says "Updated" when there was a change, "Up to date" when there was none, or "Could not read the file".
    - A task can say when it is finished, in "Done when" in its details, such as "the tests pass". Anything Claude adds to a task that Planner does not use is kept as it is.
- **plain-words**: the page never uses these words: `JSON`, `CSV`, `API`, `OAuth`, `localStorage`, `PWA`, `sync`.
- **custom-fields**: a `Custom fields` section before `Task layouts`; the test holds its exact text.
- **form-layout**: the Task layouts section says how to add, remove and reorder fields; the test holds its exact text.
- **attachment-field**: Custom fields lists Attachments among the types, and three paragraphs after the Link one say how an Attachments field keeps files in a folder for each task, how files and the folder open, and what attaching needs, what a backup leaves out and how to remove files.
- **code-fields** ("Planner: link a task's spec cards and branch"): the paragraph on Claude work ends by explaining Spec cards, Branch and Code links in Settings, exactly as the Exact code has it.

## Out of scope
Screenshots, links to other sites.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      "To rename or delete a list, open it and tap \"List options\" under its name. Deleting a list deletes its tasks too.",
=======
      "To rename or delete a list, open it and tap \"List options\" under its name. Choose a \"Colour\" there to tint the list's heading, the top of its tasks and its icon in the menu, so lists are easy to tell apart. Deleting a list deletes its tasks too. \"Duplicate list\" there makes a copy named \"<name> copy\", in the same area and with the same layout and sort, holding a fresh copy of each task still to do, with its steps unticked; files attached to tasks are not copied. \"Print list\" there prints the list's name and its tasks, without the menu, the options or the add box; open \"Completed\" first to print the done tasks too.",
>>>>>>> REPLACE
<<<<<<< SEARCH
      "Above a list's tasks, filter them by due date (no due date, overdue, today or has a due date), and, with the planning extras on, by Focus plan (including tasks with none) and priority. The list follows as tasks change, so a task given a Focus plan leaves a \"No Focus plan\" view at once. Each list keeps its filter on that device; press \"Clear filters\" to see every task. Drag to reorder only with no filter on.",
      "To change several tasks together, open \"List options\" and press \"Select tasks\". Tick the tasks, then press \"Complete\", choose a list and press \"Move\", or press \"Delete\". Tasks already done are not shown there."
=======
      "Above a list's tasks, filter them by due date (no due date, overdue, today or has a due date), and, with the planning extras on, by Focus plan (including tasks with none) and priority. The list follows as tasks change, so a task given a Focus plan leaves a \"No Focus plan\" view at once. Each filter offers only what the list's tasks have, such as the Focus plans they are in, so no choice comes up empty. Each list keeps its filter on that device; press \"Clear filters\" to see every task. Drag to reorder only with no filter on.",
      "To change several tasks together, open \"List options\" and press \"Select tasks\". Tick the tasks, then press \"Complete\", \"Add to My Day\" (they become due today), choose a list and press \"Move\", or press \"Delete\". With the planning extras on you can also choose a priority and press \"Set priority\", or choose a Focus plan and press \"Add to plan\". Tasks already done are not shown there. The list's filters stay on while you select, so \"Select all\" ticks only the tasks they show: filter first, then select."
>>>>>>> REPLACE
<<<<<<< SEARCH
      "With your own Gemini key in Settings, press \"Suggest steps with Gemini\" in a task's details to have steps written for you. If the task already has steps, Gemini adds new ones rather than repeating them. Google is sent the task's name, its list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. Tick \"Use the whole list\" first to send the names and steps of the other tasks still to do in that list too, so the steps fit with them. Delete any step you do not want. To change the order of the steps, drag one onto another. If \"Show move up and down buttons\" is ticked in Settings, you can use the arrows beside a step instead."
=======
      "With your own Gemini key in Settings, press \"Suggest steps with Gemini\" in a task's details to have steps written for you. If the task already has steps, Gemini adds new ones rather than repeating them. Google is sent the task's name, its list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. Tick \"Use the whole list\" first to send the names and steps of the other tasks still to do in that list too, so the steps fit with them. Delete any step you do not want. To change the order of the steps, drag one onto another. If \"Show move up and down buttons\" is ticked in Settings, you can use the arrows beside a step instead.",
      "With your own Gemini key in Settings, press \"Write notes and steps with Gemini\" in a task's details to have notes and steps written from the task's name. Google is sent the same details as for \"Suggest steps with Gemini\". Gemini's notes and steps are shown first, and nothing changes until you press \"Add these notes and steps\": the notes go after the task's own notes and are saved straight away, and the steps go after its steps. Press \"Discard\" to keep the task as it was.",
      "With your own Gemini key in Settings, press \"Draft a spec card with Gemini\" in a task's details to have Gemini draft a spec card for the task, in the shape the apps' cards use, from the same details. You see the card first; press \"Add to the notes\" to put it at the end of the task's notes under \"## Spec card\", where you can edit it, or \"Discard\"."
>>>>>>> REPLACE
<<<<<<< SEARCH
      "\"Done\" chooses open tasks, done ones, or both. Drag a condition to move it, within its group or to another, or use its arrows. Show the results as a list, or as a grid with a column for each field of a task layout. Press a task to open it.",
=======
      "\"Done\" chooses open tasks, done ones, or both. Drag a condition to move it, within its group or to another, or use its arrows. Show the results as a list, or as a grid with a column for each field of a task layout. Press a task to open it. Press \"Select\" to tick some or all of the results and complete, move, delete, add them to My Day, or set their priority or Focus plan together, as on a list.",
>>>>>>> REPLACE
<<<<<<< SEARCH
      "With your own Gemini key in Settings, open \"Change in bulk\" in the menu and say what should change across your lists, such as \"merge the Old list into Home\" or \"delete every done task older than a month\", then press \"Ask Gemini\".",
=======
      "With your own Gemini key in Settings, open \"Change in bulk\" in the menu and say what should change across your lists, such as \"merge the Old list into Home\" or \"delete every done task older than a month\", then press \"Ask Gemini\". Gemini can read and change every field of a task, including its notes, priority, Focus plan, size and custom fields, and can put a list in an area.",
>>>>>>> REPLACE
<<<<<<< SEARCH
      "Changed your mind? Press \"Undo\" straight after, and everything that bulk change did is put back. Google is sent your request, your list names, and each task's name, list, due date, whether it is done or starred, and when it was done, but not notes or steps."
=======
      "Changed your mind? Press \"Undo\" straight after, and everything that bulk change did is put back. Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders."
>>>>>>> REPLACE
<<<<<<< SEARCH
      "Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low) and a size: H for more than four hours, M for one to four hours, L for under an hour.",
=======
      "Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low), or set it straight from the task's row on a list page with the Priority drop-down under its title, and a size: H for more than four hours, M for one to four hours, L for under an hour.",
>>>>>>> REPLACE
```
