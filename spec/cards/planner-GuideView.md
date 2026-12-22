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
- **waiting** ("Show what Claude is waiting for me to review and approve"): Using Planner with Claude ends with a paragraph on Waiting for Ben: Claude sets it, the page in the menu lists the tasks, Approve clears it, Ask for changes with Send back clears it and adds a dated note line, and the field shows on rows, in details, in the grid and in advanced search.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): the Task layouts section says how to give one task a layout of its own with "Layout" in its details, that it is kept in details, row and grid until "The list's layout" is chosen, that a grid leaves the other columns empty, and that a hidden field is seen again by choosing a layout that has it or taking the list off its layout.
- **export** ("Export a list to json to email its details"): the Lists section, after Print list, says "Export this list" saves the list and its tasks with notes, steps and fields as a file to attach to an email, opens the share sheet on a phone, and that "Restore a backup" on another device adds the list and its tasks.
- **screenshots** ("Planner: show Claude's screenshots on a task"): the last paragraph of "Using Planner with Claude" says where Claude's screenshots show, how to open one full size and that only Claude adds them, as the test gives it.

## Out of scope
Screenshots, links to other sites.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'

const GUIDE = [
  {
    heading: "Getting started",
    paragraphs: [
      "Open Planner and type a task in the \"Add a task\" box at the top of the page, then press \"Add\" (or Enter on a keyboard). A task added in My Day goes into the first list in the menu, due today, so it shows in My Day too.",
      "On a phone, the menu is behind the menu button at the top left: tap it to see My Day, your lists and the other pages. On a computer the menu is on the left: press \"Hide menu\" at its top to give the page the whole width, and \"Show menu\" at the top of the page to bring it back; this browser remembers which you chose. If a list's name is cut short, drag the menu's right edge to make it wider, or click the edge and use the left and right arrow keys; Home puts it back to its usual width.",
      "When a task is done, tap the circle beside it. It moves down to \"Completed\".",
      "To use Planner like an app, press \"Install\" at the foot of any page for the steps on iPhone, Android and computers.",
      "Each person uses Planner on their own phone or computer, with their own lists. Nobody else sees them.",
      "To find a task, type a word in the \"Search tasks\" box at the top and press Enter.",
      "Summary, in the menu, shows at a glance what is in My Day, what is overdue and how much is left in each list. With planning extras on, it also lists every Focus plan that is not finished."
    ]
  },
  {
    heading: "My Day",
    paragraphs: [
      "My Day shows every task due today, from all your lists. To put a task in My Day, press \"Add tasks from your lists\" there, find it with the search box or \"Show\", and press \"Add to My Day\". That makes it due today, in place of any due date it had.",
      "Tomorrow, My Day shows tomorrow's tasks. A task you did not finish stays in its list and shows as overdue there and in Summary."
    ]
  },
  {
    heading: "Important and Planned",
    paragraphs: [
      "Tap the star (☆) at the right of a task to mark it important. Tasks you star appear under \"Important\" in the menu. To put them in your own order there, drag them. Their order in their own lists does not change.",
      "\"Planned\" shows every task still to do that has a due date, soonest first. \"Show\" narrows it to overdue tasks, today, tomorrow, this week or later. \"Group by\" puts the tasks under a heading for each list, or for each Focus plan when the planning extras are on. Both choices are kept on this device."
    ]
  },
  {
    heading: "Lists",
    paragraphs: [
      "To make a list, type its name in the \"New list\" box in the menu and press \"Add list\". The number beside a list is how many tasks are still to do. Lists show in the order they were made: to change it, drag a list up or down in the menu and drop it on the one whose place it should take.",
      "To rename or delete a list, open it and tap \"List options\" under its name. Choose a \"Colour\" there to tint the list's heading, the top of its tasks and its icon in the menu, so lists are easy to tell apart. \"Show as\" there shows the list as the usual rows or as a grid, a table with a column for each field of the list's task layout, in the layout's order (every field when it has none); each list remembers its choice. A page with a grid uses the full width, and a wide grid scrolls sideways inside its own box. Change a task's title, dates, drop-downs, text, numbers and check boxes right in their cells: text saves when you leave the box or press Enter, and Escape puts it back. Press \"Open\" beside a title for the rest of its details; a custom repeat, Steps, the spec cards and branch, and attachments are changed there. Deleting a list deletes its tasks too. \"Duplicate list\" there makes a copy named \"<name> copy\", in the same area and with the same layout and sort, holding a fresh copy of each task still to do, with its steps unticked; files attached to tasks are not copied. \"Print list\" there prints the list's name and its tasks, without the menu, the options or the add box; open \"Completed\" first to print the done tasks too. \"Export this list\" there saves the list and all its tasks, with their notes, steps and fields, as a file you can attach to an email; on a phone it opens the share sheet, so you can send it straight away. The file is a Planner backup of that list alone: \"Restore a backup\" on another device adds the list and its tasks there.",
      "To put a list in your own order, drag a task onto the one whose place it should take. The order is kept. You can also drag a task onto a list in the menu to move it to that list.",
      "To sort a list, open \"List options\" and choose under \"Sort by\": due date, importance (starred first, then high, medium and low priority), title, date added (newest first), any of your text, number, date, drop-down or check box fields, and, with the planning extras on, priority or Focus plan (plans by start date). Tasks with nothing in that field come last. Switch on \"Reverse order\" to run the sort the other way; tasks with nothing still come last. Your own order is kept: choose \"My order\" to go back to it. While a list is sorted, you cannot drag its tasks or use the move up and down buttons.",
      "Above a list's tasks, filter them by due date (no due date, overdue, today or has a due date), and, with the planning extras on, by Focus plan (including tasks with none) and priority. The list follows as tasks change, so a task given a Focus plan leaves a \"No Focus plan\" view at once. Each filter offers only what the list's tasks have, such as the Focus plans they are in, so no choice comes up empty. Each list keeps its filter on that device; press \"Clear filters\" to see every task. Drag to reorder only with no filter on.",
      "To change several tasks together, open \"List options\" and press \"Select tasks\". Tick the tasks, then press \"Complete\", \"Add to My Day\" (they become due today), choose a list and press \"Move\", or press \"Delete\". With the planning extras on you can also choose a priority and press \"Set priority\", or choose a Focus plan and press \"Add to plan\". Tasks already done are not shown there. The list's filters stay on while you select, so \"Select all\" ticks only the tasks they show: filter first, then select."
    ]
  },
  {
    heading: "Steps, due dates and notes",
    paragraphs: [
      "Tap a task's name to open its details. There you can change its name, move it to another list, and add a due date or notes. To take a date or reminder off, press \"Clear\" beside it. Your changes are saved when you press \"Close\", or open another task or page. To throw them away instead, press \"Cancel changes\", which shows once you have changed something. To delete a task, open it, press \"Delete task\", then \"Yes, delete this task\".",
      "Steps break a task into smaller parts. Type a step in the \"Add a step\" box and press \"Add step\". Steps are saved straight away, so \"Cancel changes\" does not undo them.",
      "With your own Gemini key in Settings, press \"Suggest steps with Gemini\" in a task's details to have steps written for you. If the task already has steps, Gemini adds new ones rather than repeating them. Google is sent the task's name, its list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. Tick \"Use the whole list\" first to send the names and steps of the other tasks still to do in that list too, so the steps fit with them. Delete any step you do not want. To change the order of the steps, drag one onto another. If \"Show move up and down buttons\" is ticked in Settings, you can use the arrows beside a step instead.",
      "With your own Gemini key in Settings, press \"Write notes and steps with Gemini\" in a task's details to have notes and steps written from the task's name. Google is sent the same details as for \"Suggest steps with Gemini\". Gemini's notes and steps are shown first, and nothing changes until you press \"Add these notes and steps\": the notes go after the task's own notes and are saved straight away, and the steps go after its steps. Press \"Discard\" to keep the task as it was.",
      "With your own Gemini key in Settings, press \"Draft a spec card with Gemini\" in a task's details to have Gemini draft a spec card for the task, in the shape the apps' cards use, from the same details. You see the card first; press \"Add to the notes\" to put it at the end of the task's notes under \"## Spec card\", where you can edit it, or \"Discard\"."
    ]
  },
  {
    heading: "Custom fields",
    paragraphs: [
      "Add your own fields to every task, such as Supplier or Cost. In Settings, under \"Custom fields\", type a name, choose a type (Text, Number, Date, Drop-down, Check box, Link or Attachments) and press \"Add field\". For a drop-down, type its options, one on each line.",
      "A Link field holds a web address. Type it with or without https://, and Task details shows an \"Open\" link beside it that opens the page in a new tab. It can also hold a Claude link, starting claude://, which opens that session in the Claude app.",
      "An Attachments field keeps files with a task. In Task details, press its file box and choose one or more files. Planner puts them straight away in a folder of their own for that task, inside a folder called Planner attachments. The task's folder is named with its title and then a long code in brackets, which is how Planner finds it again, so keep that code when you rename a folder. Renaming the task keeps the same folder, and when a repeating task comes back, the next one uses the same folder.",
      "Each file opens from the list in Task details. With Google Drive, the link under the files, such as \"Open Files folder in Google Drive\", opens the task's folder, and the spreadsheet holds its link; Planner lists only the files it put there, so add files through Planner. With a folder you chose, Task details shows where the folder is, and you open it on your computer.",
      "Attaching needs your data in Google Drive or a folder you chose (Settings); files are never kept in the browser. The files are not in a backup or the spreadsheet, and they stay where they are if you switch between Drive and a folder. To remove a file, delete it in Drive or your folder. \"Cancel changes\" does not take back files already attached, and deleting a task or the field leaves its files where they are.",
      "Your fields show after Planner's own fields in a task's details. If a list uses a task layout, add the new field to that layout too, or it stays hidden there. It then shows where you put it in the layout. When a repeating task comes back, it keeps what is in them.",
      "You can change a field's name and a drop-down's options later, and put the fields in order by dragging or with the arrows. A field's type cannot change. Deleting a field hides it and keeps what your tasks have in it in your file. A task keeps an option you have removed until you choose another."
    ]
  },
  {
    heading: "Task layouts",
    paragraphs: [
      "Some lists need dates and reminders and others do not. In Settings, under \"Task layouts\", make a layout, such as \"Checklist\". It starts with every field on its form: press \"Remove\" beside a field to take it off. A field you take off shows under \"Not on the form\", where \"Add\" and its name put it back at the end.",
      "A task's details show the fields in the order you put them in. In Settings, under \"Task layouts\", drag a field to move it, or use its arrows. Title is always first, and Steps can go between other fields. To rename a layout, type a new name in its name box and press \"Rename\".",
      "To use a layout for a list, open the list, open \"List options\" and choose it under \"Task layout\". Its tasks then open with only those fields, and each task's row in the list shows the ones it has filled in, small under its title, in the layout's order. To give one task a layout of its own, change \"Layout\" at the top of its details: the task keeps it, in its details, on its row and in a grid, until you choose \"The list's layout\" again. In a grid, a task with a layout of its own leaves empty the columns its layout does not have.",
      "Hiding a field never loses what is in it: choose a layout that has the field, or take the list off its layout, and it is still there."
    ]
  },
  {
    heading: "Advanced search",
    paragraphs: [
      "Type words in the search box at the top and press Enter to find tasks by their title or notes. On the page that opens, press \"Advanced search\" to search by any field.",
      "Add conditions: text a field contains; dates or numbers between two values, with either end left blank; lists, areas, Focus plans, priorities and drop-downs that are any of the ones you tick; and Starred or a check box that is yes or no. A task must match every condition in a group. Press \"Add OR group\" to also find tasks that match another group.",
      "\"Done\" chooses open tasks, done ones, or both. Drag a condition to move it, within its group or to another, or use its arrows. Show the results as a list, or as a grid with a column for each field of a task layout, whose cells can be changed in place as on a list. Press a task, or \"Open\" beside it in the grid, to open it. Press \"Select\" to tick some or all of the results and complete, move, delete, add them to My Day, or set their priority or Focus plan together, as on a list.",
      "Give a search a name and press \"Save search\" to use it again on any device. Choose it under \"Saved\", change it and press \"Save changes\", or rename or delete it there. If a condition cannot be used, such as an end date before the start or a field that was deleted, it says what is wrong beside it.",
    ]
  },
  {
    heading: "Change in bulk",
    paragraphs: [
      "With your own Gemini key in Settings, open \"Change in bulk\" in the menu and say what should change across your lists, such as \"merge the Old list into Home\" or \"delete every done task older than a month\", then press \"Ask Gemini\". Gemini can read and change every field of a task, including its notes, priority, Focus plan, size and custom fields, and can put a list in an area. It can also propose a change to a setting, a task layout or a saved search: once you make the changes, that waits in Settings under \"Proposed changes\", marked as Gemini's, until you press Accept. It can also propose a change to a setting, a task layout or a saved search: once you make the changes, that waits in Settings under \"Proposed changes\", marked as Gemini's, until you press Accept.",
      "Gemini only suggests. Planner lists each change in plain words with a tick box. Deletions start unticked, so nothing is deleted unless you tick it. Untick anything you do not want, then press \"Make these changes\".",
      "Changed your mind? Press \"Undo\" straight after, and everything that bulk change did is put back. Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders."
    ]
  },
  {
    heading: "Reminders",
    paragraphs: [
      "Planner cannot ring or alert you by itself. Your own calendar does that.",
      "To get an alert: open the task, choose a time under \"Reminder\", then press \"Download reminder\". Open the file that downloads and choose to add it to your calendar. Your calendar will alert you at that time."
    ]
  },
  {
    heading: "Repeating tasks",
    paragraphs: [
      "To make a task come back, choose how often under \"Repeat\" beside the \"Add a task\" box as you add it. For a task you already have, open it, choose how often under \"Repeat\" (for example Every week), and press \"Close\".",
      "For anything else, choose \"Custom\" under \"Repeat\" in the task's details: a number, then Days, Weeks, Months or Years. For Weeks you can tick the days too, such as every 2 weeks on Monday, Wednesday and Friday.",
      "When you tick it off, the next one appears straight away in its list, with its next due date. It shows in My Day on the day it is due."
    ]
  },
  {
    heading: "Moving from Microsoft To Do",
    paragraphs: [
      "Planner cannot open Microsoft To Do itself. The simplest way is to copy your tasks from Microsoft To Do, then in Planner open \"Import and export\" from the menu, paste them into the \"Tasks to import\" box, one task per line, and press the \"Import\" button.",
      "If you use Claude with the Claude in Chrome extension, you can instead press \"Ask Claude to import from Microsoft To Do\" on the same page, and Claude will do the copying for you."
    ]
  },
  {
    heading: "Backups and other devices",
    paragraphs: [
      "Your tasks are kept on this device unless you choose a folder or Google Drive in Settings. That choice is for all the apps. To keep a spare copy, open \"Import and export\" and press \"Download backup\" now and then.",
      "To use Planner on your phone and your computers, choose \"Use Google Drive\" in Settings on each, and sign in with the same Google account. On computers you can instead keep your tasks in a folder that OneDrive, Dropbox or Google Drive for desktop copies: choose \"Use a folder\" in Settings once. Planner remembers it; if the browser needs your OK again, press Open the folder in the notice at the top. If you changed the same task in both places, the latest change is kept.",
      "To let Claude work in your lists at the same time as you, press \"Let Claude edit\" in Settings (when your tasks are in a folder or Google Drive). Claude never changes your own file: it keeps its own copy beside it, and Planner merges Claude's changes in within a minute, or when you press Refresh. Claude cannot change your settings, task layouts or saved searches itself: it proposes the change, which waits in Settings under \"Proposed changes\" with Claude's reason, and is made only when you press Accept. Dismiss closes it. While any wait, the menu shows how many beside Settings, and that link opens Settings at them.",
      "The foot of every page shows the app's version and when it was last updated. Press \"What changed\" there to see what is new, or \"Install\" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it."
    ]
  },
  {
    heading: "Planning extras",
    paragraphs: [
      "For bigger plans, open Settings and tick \"Show areas, priorities and Focus plans\".",
      "Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low), or set it straight from the task's row on a list page with the Priority drop-down under its title, and a size: H for more than four hours, M for one to four hours, L for under an hour.",
      "A Focus plan is a goal with an end date, and the tasks for it. Start one from \"Focus plans\" in the menu, then add a task to it by choosing the plan under \"Focus plan\" in the task's details, or by dragging the task from its list onto the plan at the top of the menu. To plan several at once, press \"Sprint planning\" at the top of the menu: it shows each open plan with its tasks, and you can drag tasks onto a plan from a list or from search results (the grid too), drag one onto \"Drop a task here to take it off its plan\", or press its \"Take off\" button. Press \"Sprint planning\" again to see your lists. The Focus plans page shows every plan you have not finished, each with what is done and the work left. To change a plan's dates, press \"Change dates\" on that page; to rename it or change its goal, press \"Rename or change goal\". A finished plan is listed under \"Finished plans\", with a Reopen button that brings it back; tasks that left it when it finished stay out of it. The top of the menu shows a plan with its days left, or the day it starts, and a box to choose any plan you have not finished. A task in a plan shows the plan's name at the bottom right of its row.",
      "If you use Claude for work, a task's details also have \"Tokens (estimate)\" and \"Tokens (actual)\", for how much of Claude's work the task should take and did take. Type them as 200k or 1.5M. Each task page then shows \"Open work\" just under the \"Add a task\" box: the sizes and tokens of the tasks still to do. Each Focus plan shows \"Work left\". \"Spec cards\" and \"Branch\" hold the names of the task's spec cards, one per line, and the git branch its work is on; name the GitHub or Azure DevOps repository under \"Code links\" in Settings and each becomes a link that opens it."
    ]
  },
  {
    heading: "Using Planner with Claude",
    paragraphs: [
      "This is optional: you do not need it to use Planner. Claude is an AI assistant, and Claude in Chrome is an extension for the Chrome browser that lets Claude use web pages for you.",
      "With it, you can ask Claude to add tasks it finds in your email. The \"For AI assistants\" page in the menu tells Claude how. Claude only does what you ask, using the same buttons you use.",
      "When Claude or another app changes your saved file, Planner shows the change within a minute, or as soon as you come back to the page. To see it straight away, press \"Refresh\" at the top: it says \"Updated\" when there was a change, \"Up to date\" when there was none, or \"Could not read the file\".",
      "A task can say when it is finished, in \"Done when\" in its details, such as \"the tests pass\". Anything Claude adds to a task that Planner does not use is kept as it is.",
      "When Claude needs you, it sets \"Waiting for Ben\" on the task: \"Plan to approve\" or \"Build to check\". \"Waiting for Ben\" in the menu lists every task waiting, plans first, with how many beside it. Press \"Approve\" to clear it, or \"Ask for changes\", say what should change and press \"Send back\": that clears it too and adds a line dated today to the task's notes, so Claude sees what to do. The field also shows on the task's row, in its details, as a grid column and as an advanced search condition."
    ]
  }
]

export const GUIDE_SECTIONS = GUIDE.map((s) => s.heading)

export function GuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Planner user guide</h1>
      <p>Planner keeps your to-do lists on your phone or computer. It is free, needs no account, and works without the internet.</p>
      
      {GUIDE.map((section) => (
        <>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </>
      ))}
    </section>
  )
}
```
