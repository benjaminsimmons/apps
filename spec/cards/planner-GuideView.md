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
    - To change several tasks together, open "List options" and press "Select tasks". Every task starts under "Not decided". Press "Select" on a task to move it under "Selected", or "Leave out" to move it under "Not selected"; "Back to not decided" moves it back. The three buttons above the tasks show each group and how many tasks it holds: press one to see its tasks. "Select all" selects every task not yet decided, and "Select none" moves the selected ones back to "Not decided". Then press "Complete", "Add to My Day" (they become due today), choose a list and press "Move", or press "Delete". To set a field on every selected task, choose it under "Field", choose or type its value, and press "Set field". You can set the due date, Starred, "Waiting for you" and your own fields, and with the planning extras on, the priority, Focus plan and size. A date, text or number field is typed in a box: leave it blank to clear the field. Tasks already done are not shown there. The list's filters stay on while you select, so "Select all" selects only the tasks they show: filter first, then select.
  Steps, due dates and notes:
    - Tap a task's name to open its details. There you can change its name, move it to another list, and add a due date or notes. To take a date or reminder off, press "Clear" beside it. Your changes are saved when you press "Close", or open another task or page. To throw them away instead, press "Cancel changes", which shows once you have changed something. To delete a task, open it, press "Delete task", then "Yes, delete this task".
    - Steps break a task into smaller parts. Type a step in the "Add a step" box and press "Add step". Steps are saved straight away, so "Cancel changes" does not undo them.
    - To put a photo or a screenshot on a task, open it and press "Add image", then choose one: from your photos on a phone, or a file on a computer. Planner makes a big image smaller on your device, so it fits in your file (80 KB at most), and shows it to you first. Type a caption if you like and press "Add to task", or press "Cancel". The image is saved straight away, so "Cancel changes" does not take it back, and it shows under "Screenshots" in the task's details. To take an image off, press "Remove" under it, then "Yes, remove it", or "Keep it" to leave it. It goes at once, from your file and your other devices too, and cannot be brought back. Each one makes your file bigger, so keep large pictures and documents in an Attachments field instead (see "Custom fields").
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
    - To let Claude work in your lists at the same time as you, press "Let Claude edit" in Settings (when your tasks are in a folder or Google Drive). Claude never changes your own file: it keeps its own copy beside it, and Planner merges Claude's changes in within a minute, or when you press Refresh. Claude cannot change your settings, task layouts or saved searches itself: it proposes the change, which waits in Settings under "Changes Claude proposes" with Claude's reason, and is made only when you press Accept. Dismiss closes it.
    - The foot of every page shows the app's version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.
  Planning extras:
    - For bigger plans, open Settings and tick "Show areas, priorities and Focus plans".
    - Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low), or set it straight from the task's row on a list page with the Priority drop-down under its title, and a size: H for more than four hours, M for one to four hours, L for under an hour.
    - A Focus plan is a goal with an end date, and the tasks for it. Start one from "Focus plans" in the menu, then add a task to it by choosing the plan under "Focus plan" in the task's details, or by dragging the task from its list onto the plan at the top of the menu. To plan several at once, press "Sprint planning" at the top of the menu: it shows each open plan with its tasks, and you can drag tasks onto a plan from a list or from search results (the grid too), drag one onto "Drop a task here to take it off its plan", or press its "Take off" button. Press "Sprint planning" again to see your lists. The Focus plans page shows every plan you have not finished, each with what is done and the work left. To change a plan's dates, press "Change dates" on that page. The top of the menu shows a plan with its days left, or the day it starts, and a box to choose any plan you have not finished. A task in a plan shows the plan's name at the bottom right of its row.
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
- **sprint-mode** ("Have a sprint planning mode"): the Focus plan paragraph explains Sprint planning mode after the drag-onto-the-plan sentence, exactly as the Exact code has it.
- **list-show** ("Grid view should be available on all lists"): the lists paragraph says "Show as" in List options shows the list as rows or as a grid with a column for each field of its task layout, remembered for each list.
- **grid-columns** ("In grid view the fields displayed should match the chosen layout"): the lists paragraph says the grid's columns follow the layout's order, every field when the list has none.
- **row-facts** ("In list view the fields displayed should match the chosen layout"): the Task layouts section says a list's rows show the layout's fields that are filled in, in its order.
- **grid-edit** ("Grid view should allow in place editing of data"): the lists paragraph says cells change title, dates, drop-downs, text, numbers and check boxes in place, text saving on leaving the box or Enter and Escape putting it back, with Open for the rest; the advanced search paragraph says its grid is edited the same way.
- **hide-menu** ("Grid view fills the page from the left, and the left panel can collapse"): the getting-started paragraph says Hide menu and Show menu give the page the whole width on a computer and the browser remembers it; the lists paragraph says a grid page uses the full width and a wide grid scrolls sideways in its own box.
- **waiting** ("Show what Claude is waiting for me to review and approve"): Using Planner with Claude ends with a paragraph on Waiting for you: Claude sets it, the page in the menu lists the tasks, Approve clears it, Ask for changes with Send back clears it and adds a dated note line, and the field shows on rows, in details, in the grid and in advanced search.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): the Task layouts section says how to give one task a layout of its own with "Layout" in its details, that it is kept in details, row and grid until "The list's layout" is chosen, that a grid leaves the other columns empty, and that a hidden field is seen again by choosing a layout that has it or taking the list off its layout.
- **export** ("Export a list to json to email its details"): the Lists section, after Print list, says "Export this list" saves the list and its tasks with notes, steps and fields as a file to attach to an email, opens the share sheet on a phone, and that "Restore a backup" on another device adds the list and its tasks.
- **screenshots** ("Planner: show Claude's screenshots on a task"): the last paragraph of "Using Planner with Claude" says where Claude's screenshots show and how to open one full size. It ends by saying that Claude adds them through its copy of your file, that the person adds their own with "Add image", and that "Remove" under any of them takes it off, as the test gives it.
- **add-image** ("Planner: an Add image button in Task details that shrinks the image to fit"): in "Steps, due dates and notes", straight after the Steps paragraph, a paragraph on Add image. It covers:
  - choosing a photo or a file;
  - Planner making a big image smaller on the device, to fit in the file at 80 KB at most, and showing it first;
  - the optional caption, with "Add to task" or "Cancel";
  - that the image is saved at once, so "Cancel changes" does not take it back, and where it shows;
  - how to take an image off (round 2, "Add a Remove button to each image under Screenshots"): "Remove" under it, then "Yes, remove it" or "Keep it"; that it goes at once, from the file and the other devices too, and cannot be brought back;
  - that large pictures and documents belong in an Attachments field.
  The guide never says an image cannot be taken off. The test holds its exact text.

- **structured-review** ("Planner: build reviews open as a short, structured page"): the Work to approve paragraph says each one opens with Review, and what its page shows first and folds away.
- **work-orders** ("Planner: a review page with a comment on each line"): in "Using Planner with Claude", before the screenshots paragraph, one paragraph on work orders and each agent's own copy, and one on Work to approve, Approve, Send back, the review page and answers tied to the exact text, worded as in the exact code.
- **agents** ("Planner: an Agents page with who does each role, and a Claude running low switch"): in "Using Planner with Claude", after the Work to approve paragraph, a paragraph on the Agents page: who does each role, Claude running low (every role Claude would take first goes to Gemini first, as the runner does by itself at Claude's 5-hour or weekly usage limit), Pause and the waiting limit.
- **agents-can-change-files** ("Build queue: a build or fix never goes to an agent that cannot change files"): the Agents page paragraph says typing and fixing the code are the exception: Gemini cannot change files, so those wait for Claude and the task's work order says so.
- **branch-review** ("Planner: Gemini reviews a task's branch diff"): after the Agents paragraph, a paragraph on "Review the branch with Gemini": what is read from GitHub with no sign-in, what Google is sent, and where the findings go.
- **work-issue** ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): after the branch review paragraph, a paragraph on "Post for a runner that cannot reach Drive": the link to submit in GitHub, the token used for one post and never saved, and what the issue holds.
- **on-test-site** ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): the Work to approve paragraph says a build shows once it is on the test site to try, and that until then its "Work order" says so, and why when it could not be put there.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): the agents paragraph says to press "Start work" in a task's details, or "Start work on" on a Focus plan for every open task with no work order, and that either writes the work order to your file with who does each role from the Agents page.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the guide calls the waiting page "Waiting for you" and never names Ben.

- **coding** ("Planner: a setting that turns on coding with AI"): the Claude section has, just before the paragraph starting "Agents such as Claude, Qwen and Gemini", the paragraph: "Coding with AI, in Settings, is for building software with AI agents. Switch it on to see the Agents page, Start work and the work orders, Work to approve on \"Waiting for you\", \"Let Qwen edit\" and \"Let Gemini edit\", and the Gemini branch review. It is off unless you switch it on, or your file already has a work order."
- **select-pick** ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): three sentences change, and the test holds their exact text. The Lists paragraph on selecting tasks says every task starts under "Not decided", how "Select", "Leave out" and "Back to not decided" move a task, what the three buttons above the tasks show, what "Select all" and "Select none" do, then the actions, then: `To set a field on every selected task, choose it under "Field", choose or type its value, and press "Set field".`, which fields can be set (and which need the planning extras), and that a box left blank clears the field. The Advanced search paragraph's Select sentence says the results are worked through as on a list, then ends with the example `choose "Waiting for you" under "Field" and "Nothing" as its value, and press "Set field".` The Waiting for you paragraph in "Using Planner with Claude" ends `To set or clear it on many tasks at once, select them on a list or in search results, choose "Waiting for you" under "Field" and press "Set field".` The guide no longer names "Set priority", "Add to plan" or "Set waiting", nor says to tick the tasks.
- **bulk-waiting** ("Planner: bulk set Waiting for you from search results"): the first Change in bulk paragraph names "Waiting for you" among the fields Gemini can change (`including its notes, priority, Focus plan, size, "Waiting for you" and custom fields`), and says once, not twice, that Gemini can propose a change to a setting, a task layout or a saved search.

- **hide-done** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): two paragraphs change, and the test holds their exact text.
  - The Lists paragraph on filters (starting "Above a list's tasks, filter them by due date") ends, after "Drag to reorder only with no filter on.", with: `Switch on "Hide completed tasks" there to leave the list's done tasks out: "Completed" goes from under the list, and "Showing" and the filter choices count only the tasks still to do. Each list keeps that switch on that device, and "Clear filters" leaves it as it is.`
  - The first Advanced search paragraph reads: `Type words in the search box at the top and press Enter to find tasks by their title or notes. On the page that opens, switch on "Hide completed tasks" to see only the tasks still to do; this device keeps that choice. Press "Advanced search" there to search by any field.`
- **sprint-pick**: the Focus plan paragraph says how to plan with taps on the Plan a sprint page ("Sprint planning mode for iphone").
- **dev-areas**: the Coding with AI paragraph explains Development areas, and Start work names development areas ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").
- **attachments-to-agents**: the attachment and Start work paragraphs say the agents get a task's notes, steps and attached files ("Build queue: the runner gives Claude every file attached to a task when it writes the cards").

## Out of scope
Screenshots, links to other sites.

## Exact code
Written against the current file; the runner applies it and runs the checks.

```
<<<<<<< SEARCH
      "\"Agents\" in the menu says who does each role on a task's work, each tried in order, and lets you choose another first choice for any role. Switch on \"Claude running low\" when Claude is running out, and every role Claude would take first goes to Gemini first. The runner does the same by itself while Claude's 5-hour or weekly limit is nearly used up, at 80% unless you set another share. \"Pause all new work\" stops the agents starting anything new until you press Resume, and no new build starts while as many items wait on you as the waiting limit says.",
=======
      "\"Agents\" in the menu says who does each role on a task's work, each tried in order, and lets you choose another first choice for any role. Switch on \"Claude running low\" when Claude is running out, and every role Claude would take first goes to Gemini first, except typing and fixing the code: Gemini cannot change files, so those wait for Claude and the task's work order says so. The runner does the same by itself while Claude's 5-hour or weekly limit is nearly used up, at 80% unless you set another share. \"Pause all new work\" stops the agents starting anything new until you press Resume, and no new build starts while as many items wait on you as the waiting limit says.",
>>>>>>> REPLACE
```
