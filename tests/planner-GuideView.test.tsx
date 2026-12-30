// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GUIDE_SECTIONS, GuideView } from '../src/planner/GuideView.tsx'

const sectionText = (container: HTMLElement, heading: string): string => {
  const h = Array.from(container.querySelectorAll('h2')).find((e) => e.textContent === heading)
  let text = ''
  let el = h?.nextElementSibling
  while (el && el.tagName !== 'H2') {
    text += ' ' + (el.textContent ?? '')
    el = el.nextElementSibling
  }
  return text
}

describe('GuideView', () => {
  it('heading', () => {
    render(<GuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Planner keeps your to-do lists on your phone or computer\./)).toBeTruthy()
  })
  it('sections', () => {
    expect(GUIDE_SECTIONS).toEqual([
      'Getting started', 'Dates in words, and speaking', 'My Day', 'Important and Planned', 'Lists', 'Steps, due dates and notes', 'Custom fields', 'Task layouts', 'Advanced search', 'Change in bulk', 'Reminders',
      'Repeating tasks', 'Moving from Microsoft To Do', 'Backups and other devices', 'Planning extras', 'Using Planner with Claude', 'Sharing with someone', 'Building apps',
    ])
    render(<GuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(GUIDE_SECTIONS)
  })
  it('content', () => {
    const { container } = render(<GuideView />)
    const guide: [string, string[]][] = [
      [
        "Getting started",
        [
          "Open Planner and type a task in the \"Add a task\" box at the top of the page, then press \"Add\" (or Enter on a keyboard). A task added in My Day goes into the first list in the menu, due today, so it shows in My Day too.",
          "On a phone, the menu is behind the menu button at the top left: tap it to see My Day, your lists and the other pages. On a computer the menu is on the left: press \"Hide menu\" at its top to give the page the whole width, and \"Show menu\" at the top of the page to bring it back; this browser remembers which you chose. If a list's name is cut short, drag the menu's right edge to make it wider, or click the edge and use the left and right arrow keys; Home puts it back to its usual width.",
          "When a task is done, tap the circle beside it. It moves down to \"Completed\".",
          "To use Planner like an app, press \"Install\" at the foot of any page for the steps on iPhone, Android and computers.",
          "Each person uses Planner on their own phone or computer, with their own lists. Nobody else sees them.",
          "To find a task, type a word in the \"Search tasks\" box at the top and press Enter; on a phone, press the magnifying glass at the top to open the box. To search by any field instead, press \"Advanced\" beside the box.",
          "Summary, in the menu, shows at a glance what is in My Day, what is overdue and how much is left in each list. With planning extras on, it also lists every Focus plan that is not finished."
        ]
      ],
      [
        "Dates in words, and speaking",
        [
          "You can say when a task is due as you type it in the \"Add a task\" box: end it with a day, a time or how often, such as \"Call the dentist Friday 3pm\", \"Pay the rent 5 Jan\" or \"Water the plants every Monday\". A line under the box shows the due date, reminder and repeat Planner read before you add it; press \"Keep the words as typed\" to leave them in the name. Only the end is read, so \"Sunday roast\" stays as it is.",
          "To add tasks by speaking, press \"Speak tasks\" under the \"Add a task\" box and say the task, with its day if you like. Say \"next task\" to start another one. The tasks show for you to change, leave out or keep in your exact words, and none is added until you press \"Add\". The button shows only in browsers that can listen. If it is not there, or your phone does not allow it, use the microphone on your phone's keyboard in the box instead."
        ]
      ],
      [
        "My Day",
        [
          "My Day shows every task due today, from all your lists. To put a task in My Day, press \"Add tasks from your lists\" there, find it with the search box or \"Show\", and press \"Add to My Day\". That makes it due today, in place of any due date it had.",
          "Tomorrow, My Day shows tomorrow's tasks. A task you did not finish stays in its list and shows as overdue there and in Summary."
        ]
      ],
      [
        "Important and Planned",
        [
          "Tap the star (☆) at the right of a task to mark it important. Tasks you star appear under \"Important\" in the menu. To put them in your own order there, drag them. Their order in their own lists does not change.",
          "\"Planned\" shows every task still to do that has a due date, soonest first. \"Show\" narrows it to overdue tasks, today, tomorrow, this week or later. \"Group by\" puts the tasks under a heading for each list, or for each Focus plan when the planning extras are on. Both choices are kept on this device."
        ]
      ],
      [
        "Lists",
        [
          "To make a list, type its name in the \"New list\" box in the menu and press \"Add list\". The number beside a list is how many tasks are still to do. Lists show in the order they were made: to change it, drag a list up or down in the menu and drop it on the one whose place it should take.",
          "To rename or delete a list, open it and tap \"List options\" under its name. Choose a \"Colour\" there to tint the list's heading, the top of its tasks and its icon in the menu, so lists are easy to tell apart. \"Show as\" there shows the list as the usual rows or as a grid, a table with a column for each field of the list's task layout, in the layout's order (every field when it has none); each list remembers its choice. A page with a grid uses the full width, and a wide grid scrolls sideways inside its own box. Change a task's title, dates, drop-downs, text, numbers and check boxes right in their cells: text saves when you leave the box or press Enter, and Escape puts it back. Press \"Open\" beside a title for the rest of its details; a custom repeat, Steps, the spec cards and branch, and attachments are changed there. Deleting a list deletes its tasks too. \"Duplicate list\" there makes a copy named \"<name> copy\", in the same area and with the same layout and sort, holding a fresh copy of each task still to do, with its steps unticked; files attached to tasks are not copied. \"Print list\" there prints the list's name and its tasks, without the menu, the options or the add box; open \"Completed\" first to print the done tasks too. \"Export this list\" there saves the list and all its tasks, with their notes, steps and fields, as a file you can attach to an email; on a phone it opens the share sheet, so you can send it straight away. The file is a Planner backup of that list alone: \"Restore a backup\" on another device adds the list and its tasks there.",
          "To put a list in your own order, drag a task onto the one whose place it should take. The order is kept. You can also drag a task onto a list in the menu to move it to that list.",
          "To sort a list, open \"List options\" and choose under \"Sort by\": due date, importance (starred first, then high, medium and low priority), title, date added (newest first), any of your text, number, date, drop-down or check box fields, and, with the planning extras on, priority or Focus plan (plans by start date). Tasks with nothing in that field come last. Switch on \"Reverse order\" to run the sort the other way; tasks with nothing still come last. Your own order is kept: choose \"My order\" to go back to it. While a list is sorted, you cannot drag its tasks or use the move up and down buttons.",
          "To filter a list, open \"List options\" under its name: the filters come first there, so they stay folded away until you need them. Filter by due date (no due date, overdue, today or has a due date), and, with the planning extras on, by Focus plan (including tasks with none) and priority. While a filter is on, a line under \"List options\" says how many tasks it shows, such as \"Showing 2 of 5 tasks.\", even with the options closed; press \"Clear filters\" beside it to see every task. The list follows as tasks change, so a task given a Focus plan leaves a \"No Focus plan\" view at once. Each filter offers only what the list's tasks have, such as the Focus plans they are in, so no choice comes up empty. Each list keeps its filter on that device. Drag to reorder only with no filter on. Switch on \"Hide completed tasks\" there to leave the list's done tasks out: \"Completed\" goes from under the list, and \"Showing\" and the filter choices count only the tasks still to do. Each list keeps that switch on that device, and \"Clear filters\" leaves it as it is.",
          "To search a list, type words in \"Search this list\" above its tasks: the list shows only the tasks whose title or notes have those words, with its filters still on, and \"Showing\" counts them. \"Clear filters\" empties the box too, and you can drag to reorder only while it is empty. The box starts empty each time you open a list, and its words stay while you select tasks. To search more widely, press \"Advanced search on this list\": Advanced search opens with the condition \"List\" set to this list and, if you typed words, \"Title or notes\" containing them. Tick more lists in that condition to search them too, or press its \"Remove\" to search every list.",
          "To change several tasks together, open \"List options\" and press \"Select tasks\". Every task starts under \"Not decided\". Press \"Select\" on a task to move it under \"Selected\", or \"Leave out\" to move it under \"Not selected\"; \"Back to not decided\" moves it back. The three buttons above the tasks show each group and how many tasks it holds: press one to see its tasks. \"Select all\" selects every task not yet decided, and \"Select none\" moves the selected ones back to \"Not decided\". Then press \"Complete\", \"Add to My Day\" (they become due today), choose a list and press \"Move\", or press \"Delete\". To set a field on every selected task, choose it under \"Field\", choose or type its value, and press \"Set field\". You can set the due date, Starred, \"Waiting for you\" and your own fields, and with the planning extras on, the priority, Focus plan and size. A date, text or number field is typed in a box: leave it blank to clear the field. Tasks already done are not shown there. The list's filters and search stay on while you select, so \"Select all\" selects only the tasks they show: filter first, then select."
        ]
      ],
      [
        "Steps, due dates and notes",
        [
          "Tap a task's name to open its details. There you can change its name, move it to another list, and add a due date or notes. To take a date or reminder off, press \"Clear\" beside it. Your changes are saved when you press \"Close\", or open another task or page. To throw them away instead, press \"Cancel changes\", which shows once you have changed something. To delete a task, open it, press \"Delete task\", then \"Yes, delete this task\".",
          "Steps break a task into smaller parts. Type a step in the \"Add a step\" box and press \"Add step\". Steps are saved straight away, so \"Cancel changes\" does not undo them.",
          "To put a photo or a screenshot on a task, open it and press \"Add image\", then choose one: from your photos on a phone, or a file on a computer. Planner makes a big image smaller on your device, so it fits in your file (80 KB at most), and shows it to you first. Type a caption if you like and press \"Add to task\", or press \"Cancel\". The image is saved straight away, so \"Cancel changes\" does not take it back, and it shows under \"Screenshots\" in the task's details. To take an image off, press \"Remove\" under it, then \"Yes, remove it\", or \"Keep it\" to leave it. It goes at once, from your file and your other devices too, and cannot be brought back. Each one makes your file bigger, so keep large pictures and documents in an Attachments field instead (see \"Custom fields\").",
          "With your own Gemini key in Settings, press \"Suggest steps with Gemini\" in a task's details to have steps written for you. If the task already has steps, Gemini adds new ones rather than repeating them. Google is sent the task's name, its list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. Tick \"Use the whole list\" first to send the names and steps of the other tasks still to do in that list too, so the steps fit with them. Delete any step you do not want. To change the order of the steps, drag one onto another. If \"Show move up and down buttons\" is ticked in Settings, you can use the arrows beside a step instead.",
          "With your own Gemini key in Settings, press \"Write notes and steps with Gemini\" in a task's details to have notes and steps written from the task's name. Google is sent the same details as for \"Suggest steps with Gemini\". Gemini's notes and steps are shown first, and nothing changes until you press \"Add these notes and steps\": the notes go after the task's own notes and are saved straight away, and the steps go after its steps. Press \"Discard\" to keep the task as it was."
        ]
      ],
      [
        "Custom fields",
        [
          "Add your own fields to every task, such as Supplier or Cost. In Settings, under \"Custom fields\", type a name, choose a type (Text, Number, Date, Drop-down, Check box, Link or Attachments) and press \"Add field\". For a drop-down, type its options, one on each line.",
          "A Link field holds a web address. Type it with or without https://, and Task details shows an \"Open\" link beside it that opens the page in a new tab. It can also hold a Claude link, starting claude://, which opens that session in the Claude app.",
          "An Attachments field keeps files with a task. In Task details, press its file box and choose one or more files. Planner puts them straight away in a folder of their own for that task, inside a folder called Planner attachments. The task's folder is named with its title and then a long code in brackets, which is how Planner finds it again, so keep that code when you rename a folder. Renaming the task keeps the same folder, and when a repeating task comes back, the next one uses the same folder.",
          "Each file opens from the list in Task details. With Google Drive, the link under the files, such as \"Open Files folder in Google Drive\", opens the task's folder, and the spreadsheet holds its link; Planner lists only the files it put there, so add files through Planner. With a folder you chose, Task details shows where the folder is, and you open it on your computer.",
          "Attaching needs your data in Google Drive or a folder you chose (Settings); files are never kept in the browser. With Coding with AI on, the agents working on a task get its attached files too. The files are not in a backup or the spreadsheet, and they stay where they are if you switch between Drive and a folder. To remove a file, delete it in Drive or your folder. \"Cancel changes\" does not take back files already attached, and deleting a task or the field leaves its files where they are.",
          "Your fields show after Planner's own fields in a task's details. If a list uses a task layout, add the new field to that layout too, or it stays hidden there. It then shows where you put it in the layout. When a repeating task comes back, it keeps what is in them.",
          "You can change a field's name and a drop-down's options later, and put the fields in order by dragging or with the arrows. A field's type cannot change. Deleting a field hides it and keeps what your tasks have in it in your file. A task keeps an option you have removed until you choose another."
        ]
      ],
      [
        "Task layouts",
        [
          "Some lists need dates and reminders and others do not. In Settings, under \"Task layouts\", make a layout, such as \"Checklist\". It starts with every field on its form: press \"Remove\" beside a field to take it off. A field you take off shows under \"Not on the form\", where \"Add\" and its name put it back at the end.",
          "A task's details show the fields in the order you put them in. In Settings, under \"Task layouts\", drag a field to move it, or use its arrows. Title is always first, and Steps can go between other fields. To rename a layout, type a new name in its name box and press \"Rename\".",
          "To use a layout for a list, open the list, open \"List options\" and choose it under \"Task layout\". Its tasks then open with only those fields, and each task's row in the list shows the ones it has filled in, small under its title, in the layout's order. To give one task a layout of its own, change \"Layout\" at the top of its details: the task keeps it, in its details, on its row and in a grid, until you choose \"The list's layout\" again. In a grid, a task with a layout of its own leaves empty the columns its layout does not have.",
          "Hiding a field never loses what is in it: choose a layout that has the field, or take the list off its layout, and it is still there."
        ]
      ],
      [
        "Advanced search",
        [
          "Type words in the search box at the top and press Enter to find tasks by their title or notes. On the page that opens, switch on \"Hide completed tasks\" to see only the tasks still to do; this device keeps that choice. Press \"Advanced search\" there to search by any field. To go straight to Advanced search, press \"Advanced\" beside the search box instead of Enter. Either way, the search starts with your words as the condition \"Title or notes\"; change it, add more, and save it like any other.",
          "Add conditions: text a field contains, or \"Title or notes\" for words in either; dates or numbers between two values, with either end left blank; lists, areas, Focus plans, priorities and drop-downs that are any of the ones you tick; and Starred or a check box that is yes or no. A task must match every condition in a group. Press \"Add OR group\" to also find tasks that match another group.",
          "\"Done\" chooses open tasks, done ones, or both. Drag a condition to move it, within its group or to another, or use its arrows. Show the results as a list, or as a grid with a column for each field of a task layout, whose cells can be changed in place as on a list. Press a task, or \"Open\" beside it in the grid, to open it. Press \"Select\" to work through the results as on a list, under \"Not decided\", \"Selected\" and \"Not selected\", then complete, move or delete the selected ones, add them to My Day, or set a field on them all with \"Set field\". For example, to clear every build waiting for you, add the condition \"Waiting for you\" with \"Build to check\" ticked, press \"Select\" and \"Select all\", choose \"Waiting for you\" under \"Field\" and \"Nothing\" as its value, and press \"Set field\".",
          "Give a search a name and press \"Save search\" to use it again on any device. Choose it under \"Saved\", change it and press \"Save changes\", or rename or delete it there. If a condition cannot be used, such as an end date before the start or a field that was deleted, it says what is wrong beside it."
        ]
      ],
      [
        "Change in bulk",
        [
          "With your own Gemini key in Settings, open \"Change in bulk\" in the menu and say what should change across your lists, such as \"merge the Old list into Home\" or \"delete every done task older than a month\", then press \"Ask Gemini\". Gemini can read and change every field of a task, including its notes, priority, Focus plan, size, \"Waiting for you\" and custom fields, and can put a list in an area. It can also propose a change to a setting, a task layout or a saved search: once you make the changes, that waits in Settings under \"Proposed changes\", marked as Gemini's, until you press Accept.",
          "Gemini only suggests. Planner lists each change in plain words with a tick box. Deletions start unticked, so nothing is deleted unless you tick it. Untick anything you do not want, then press \"Make these changes\".",
          "Changed your mind? Press \"Undo\" straight after, and everything that bulk change did is put back. Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders."
        ]
      ],
      [
        "Reminders",
        [
          "While Planner is open, on any page, it alerts you at a task's \"Reminder\" time: a box at the bottom of the page names the task, with \"Open\" and \"Dismiss\". To see it over your other apps too, open a task with a reminder and press \"Alert me on this device as well\", then allow notifications. On an iPhone, add Planner to your Home Screen first, because the button shows only there; an iPhone also pauses Planner while you use another app, so put reminders that matter in your calendar. A reminder that passed in the last day while Planner was closed shows when you next open it, and each stays until you open or dismiss it.",
          "Planner cannot alert you while it is closed, but your calendar can. Open the task, choose a time under \"Reminder\", then press \"Add to Google Calendar\": it opens with the task filled in, and you press Save there. For another calendar, press \"Download reminder\" and open the file. If you change or finish the task later, change the calendar too: Planner does not."
        ]
      ],
      [
        "Repeating tasks",
        [
          "To make a task come back, choose how often under \"Repeat\" beside the \"Add a task\" box as you add it. For a task you already have, open it, choose how often under \"Repeat\" (for example Every week), and press \"Close\".",
          "For anything else, choose \"Custom\" under \"Repeat\" in the task's details: a number, then Days, Weeks, Months or Years. For Weeks you can tick the days too, such as every 2 weeks on Monday, Wednesday and Friday.",
          "When you tick it off, the next one appears straight away in its list, with its next due date. It shows in My Day on the day it is due."
        ]
      ],
      [
        "Moving from Microsoft To Do",
        [
          "Planner cannot open Microsoft To Do itself. The simplest way is to copy your tasks from Microsoft To Do, then in Planner open \"Import and export\" from the menu, paste them into the \"Tasks to import\" box, one task per line, and press the \"Import\" button.",
          "If you use Claude with the Claude in Chrome extension, you can instead press \"Ask Claude to import from Microsoft To Do\" on the same page, and Claude will do the copying for you."
        ]
      ],
      [
        "Backups and other devices",
        [
          "Your tasks are kept on this device unless you choose a folder or Google Drive in Settings. That choice is for all the apps. To keep a spare copy, open \"Import and export\" and press \"Download backup\" now and then. If you use Google Drive, do it with the internet on, so the documents of finished AI work are in it too; Planner says if any are not.",
          "To use Planner on your phone and your computers, choose \"Use Google Drive\" in Settings on each, and sign in with the same Google account. On computers you can instead keep your tasks in a folder that OneDrive, Dropbox or Google Drive for desktop copies: choose \"Use a folder\" in Settings once. Planner remembers it; if the browser needs your OK again, press Open the folder in the notice at the top. If you changed the same task in both places, the latest change is kept.",
          "To let Claude work in your lists at the same time as you, press \"Let Claude edit\" in Settings (when your tasks are in a folder or Google Drive). Claude never changes your own file: it keeps its own copy beside it, and Planner merges Claude's changes in within a minute, or when you press Sync. Claude cannot change your settings, task layouts or saved searches itself: it proposes the change, which waits in Settings under \"Proposed changes\" with Claude's reason, and is made only when you press Accept. Dismiss closes it. While any wait, the menu shows how many beside Settings, and that link opens Settings at them.",
          "Claude in a cloud session, such as on your phone, cannot change your files in Google Drive. To let it work in your lists too, make a private GitHub repository for its copy, and under \"Claude in the cloud\" in Settings (shown when your tasks are in a folder or Google Drive) enter the repository and a GitHub token that can only read it. Claude saves its changes there, in planner-cloud.json, and Planner merges them in the same way. The token stays in the browser you enter it in: Planner there brings the changes in while it is open and saves them to your file, so your other devices get them too. That section says how the last read went, and if GitHub stops accepting the token, a notice at the top of Planner says so: make a new token and enter it there.",
          "The foot of every page shows the app's version and when it was last updated. Press \"What changed\" there to see what is new, or \"Install\" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it."
        ]
      ],
      [
        "Planning extras",
        [
          "For bigger plans, open Settings and tick \"Show areas, priorities and Focus plans\".",
          "Areas group your lists, such as Home and Work: make them in Settings, and choose each list's area there too. In a task's details you can set a priority (High, Medium or Low), or set it straight from the task's row on a list page with the Priority drop-down under its title, and a size: H for more than four hours, M for one to four hours, L for under an hour.",
          "A Focus plan is a goal with an end date, and the tasks for it. Start one from \"Focus plans\" in the menu, then add a task to it by choosing the plan under \"Focus plan\" in the task's details, or by dragging the task from its list onto the plan at the top of the menu. To put many tasks in a plan at once, press \"Plan a sprint in App Builder\" on it (see \"Building apps\"). The Focus plans page shows every plan you have not finished, each with what is done and the work left. To change a plan's dates, press \"Change dates\" on that page; to rename it or change its goal, press \"Rename or change goal\". A finished plan is listed under \"Finished plans\", with a Reopen button that brings it back; tasks that left it when it finished stay out of it. The top of the menu shows a plan with its days left, or the day it starts, and a box to choose any plan you have not finished. A task in a plan shows the plan's name at the bottom right of its row.",
          "If you use Claude for work, a task's details also have \"Tokens (estimate)\" and \"Tokens (actual)\", for how much of Claude's work the task should take and did take. Type them as 200k or 1.5M. Each task page then shows \"Open work\" just under the \"Add a task\" box: the sizes and tokens of the tasks still to do. Each Focus plan shows \"Work left\". \"Spec cards\" and \"Branch\" hold the names of the task's spec cards, one per line, and the git branch its work is on; name the GitHub or Azure DevOps repository under \"Code links\" in App Builder's Settings and each becomes a link that opens it.",
          "Each Focus plan has a sprint review, a page listing what was done and what carried over. Press a plan's name under \"Finished plans\", or \"Sprint review so far in App Builder\" on a plan you have not finished: it opens in App Builder."
        ]
      ],
      [
        "Using Planner with Claude",
        [
          "This is optional: you do not need it to use Planner. Claude is an AI assistant, and Claude in Chrome is an extension for the Chrome browser that lets Claude use web pages for you.",
          "With it, you can ask Claude to add tasks it finds in your email. The \"For AI assistants\" page in the menu tells Claude how. Claude only does what you ask, using the same buttons you use.",
          "When Claude or another app changes your saved file, Planner shows the change within a minute, or as soon as you come back to the page. To see it straight away, press \"Sync\" at the top (\"Refresh\" while your tasks are kept in this browser only): it says \"Updated\" when there was a change, or \"Up to date\" when there was none. Planner works with no internet: every change is saved on this device first, and a line at the bottom says when there is no connection. While changes wait, Sync turns amber; they are sent by themselves when the connection is back, or when you press Sync. With Google Drive, whichever app is open also sends the changes waiting in the others. If your Google Drive sign-in has run out, Sync signs you in first.",
          "A task can say when it is finished, in \"Done when\" in its details, such as \"the tests pass\". Anything Claude adds to a task that Planner does not use is kept as it is.",
          "When Claude needs you, it sets \"Waiting for you\" on the task: \"Plan to approve\" or \"Build to check\". \"Waiting for you\" in the menu lists every task waiting, plans first, with how many beside it. Press \"Approve\" to clear it, or \"Ask for changes\", say what should change and press \"Send back\": that clears it too and adds a line dated today to the task's notes, so Claude sees what to do. The field also shows on the task's row, in its details, as a grid column and as an advanced search condition. To set or clear it on many tasks at once, select them on a list or in search results, choose \"Waiting for you\" under \"Field\" and press \"Set field\".",
          "Claude can put screenshots on a task, such as one before and one after a change. They show under \"Screenshots\" in the task's details, each with its caption and when it was added. Press one to see it full size, and press \"Close\" or Escape to go back. Claude adds them through its copy of your file; to add your own, press \"Add image\", and to take any of them off, press \"Remove\" under it (see \"Steps, due dates and notes\")."
        ]
      ],
      [
        "Building apps",
        [
          "Building software with AI agents has an app of its own, App Builder, which you open from \"All apps\". It uses the same tasks as Planner: the same file, lists and search. A change in one shows in the other, so there is nothing to copy or move.",
          "Start work, the work to approve, the Agents page, planning and reviewing a sprint, and releasing are all there. Its Guide explains each.",
          "While Coding with AI is on in App Builder's Settings, a task's details in Planner say how far its work order has got, with \"Open in App Builder\" to go to the same task there. \"Waiting for you\" in Planner lists the tasks with \"Waiting for you\" set, and links to App Builder when work waits there. The areas ticked as \"Development areas\" in App Builder's Settings show only there while the planning extras are on: Planner leaves their lists and tasks, and sprints of only those tasks, out of its menu, My Day, Important, Planned, Summary and Focus plans. A sprint with other tasks too stays, showing only those, and search still finds every task. If you do not build software, you can ignore App Builder."
        ]
      ]
    ]
    for (const [heading, paragraphs] of guide) expect(sectionText(container, heading).trim(), heading).toBe(paragraphs.join(' '))
  })
  it('plain-words', () => {
    const { container } = render(<GuideView />)
    const text = container.textContent ?? ''
    for (const word of ['JSON', 'CSV', 'API', 'OAuth', 'localStorage', 'PWA', 'sync']) expect(text).not.toContain(word)
  })
  it('screenshots: the Claude section says where Claude\'s screenshots show, how to open one full size, and how to add your own ("Planner: show Claude\'s screenshots on a task")', () => {
    const { container } = render(<GuideView />)
    expect(sectionText(container, 'Using Planner with Claude')).toContain('Claude can put screenshots on a task, such as one before and one after a change. They show under "Screenshots" in the task\'s details, each with its caption and when it was added. Press one to see it full size, and press "Close" or Escape to go back. Claude adds them through its copy of your file; to add your own, press "Add image", and to take any of them off, press "Remove" under it (see "Steps, due dates and notes").')
    expect(container.textContent).not.toContain('Only Claude adds them')
  })
  it('add-image ("Planner: an Add image button in Task details that shrinks the image to fit"): straight after the steps paragraph, Steps, due dates and notes says how to add an image', () => {
    const { container } = render(<GuideView />)
    const heading = Array.from(container.querySelectorAll('h2')).find((h) => h.textContent === 'Steps, due dates and notes')
    const steps = heading?.nextElementSibling?.nextElementSibling
    expect(steps?.textContent).toMatch(/^Steps break a task into smaller parts\./)
    expect(steps?.nextElementSibling?.textContent).toBe('To put a photo or a screenshot on a task, open it and press "Add image", then choose one: from your photos on a phone, or a file on a computer. Planner makes a big image smaller on your device, so it fits in your file (80 KB at most), and shows it to you first. Type a caption if you like and press "Add to task", or press "Cancel". The image is saved straight away, so "Cancel changes" does not take it back, and it shows under "Screenshots" in the task\'s details. To take an image off, press "Remove" under it, then "Yes, remove it", or "Keep it" to leave it. It goes at once, from your file and your other devices too, and cannot be brought back. Each one makes your file bigger, so keep large pictures and documents in an Attachments field instead (see "Custom fields").')
    expect(container.textContent).not.toContain('cannot be taken off')
  })

  it('no-ben ("Planner: name the waiting page for whoever uses Planner"): the guide names the waiting page "Waiting for you" and never says Ben', () => {
    const { container } = render(<GuideView />)
    expect(container.textContent).toContain('"Waiting for you" in the menu')
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('select-pick ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): Lists, Advanced search and the Claude section describe the three groups and Set field', () => {
    const { container } = render(<GuideView />)
    const lists = sectionText(container, 'Lists')
    expect(lists).toContain('Every task starts under "Not decided". Press "Select" on a task to move it under "Selected", or "Leave out" to move it under "Not selected"; "Back to not decided" moves it back.')
    expect(lists).toContain('To set a field on every selected task, choose it under "Field", choose or type its value, and press "Set field".')
    expect(lists).not.toContain('Tick the tasks')
    expect(sectionText(container, 'Advanced search')).toContain('choose "Waiting for you" under "Field" and "Nothing" as its value, and press "Set field".')
    expect(sectionText(container, 'Using Planner with Claude')).toContain('To set or clear it on many tasks at once, select them on a list or in search results, choose "Waiting for you" under "Field" and press "Set field".')
    for (const old of ['Set waiting', 'Set priority', 'Add to plan']) expect(container.textContent).not.toContain(old)
  })
  it('bulk-waiting ("Planner: bulk set Waiting for you from search results"): Change in bulk names Waiting for you among the fields Gemini changes, and says the propose sentence once', () => {
    const { container } = render(<GuideView />)
    const text = sectionText(container, 'Change in bulk')
    expect(text).toContain('including its notes, priority, Focus plan, size, "Waiting for you" and custom fields')
    expect(text.split('It can also propose a change to a setting, a task layout or a saved search').length).toBe(2)
  })
  it('hide-done ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): the Lists and Advanced search sections say how to hide completed tasks', () => {
    const { container } = render(<GuideView />)
    expect(sectionText(container, 'Lists')).toContain('Switch on "Hide completed tasks" there to leave the list\'s done tasks out: "Completed" goes from under the list, and "Showing" and the filter choices count only the tasks still to do. Each list keeps that switch on that device, and "Clear filters" leaves it as it is.')
    expect(sectionText(container, 'Advanced search')).toContain('On the page that opens, switch on "Hide completed tasks" to see only the tasks still to do; this device keeps that choice.')
  })
  it('filters-folded ("Filters should be included in the expandable and collapsible list option to save space on screen"): the Lists section says the filters are inside List options and the Showing line stays in sight while it is closed', () => {
    const { container } = render(<GuideView />)
    const lists = sectionText(container, 'Lists')
    expect(lists).toContain('To filter a list, open "List options" under its name: the filters come first there, so they stay folded away until you need them.')
    expect(lists).toContain('While a filter is on, a line under "List options" says how many tasks it shows, such as "Showing 2 of 5 tasks.", even with the options closed; press "Clear filters" beside it to see every task.')
    expect(lists).not.toContain('Above a list\'s tasks, filter them')
  })
  it('search-list ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): Getting started, Lists and Advanced search say how to search a list and open Advanced search without pressing Enter', () => {
    const { container } = render(<GuideView />)
    expect(sectionText(container, 'Getting started')).toContain('To search by any field instead, press "Advanced" beside the box.')
    const lists = sectionText(container, 'Lists')
    expect(lists).toContain('To search a list, type words in "Search this list" above its tasks')
    expect(lists).toContain('press "Advanced search on this list": Advanced search opens with the condition "List" set to this list')
    expect(lists).toContain('or press its "Remove" to search every list.')
    expect(lists).toContain('The list\'s filters and search stay on while you select')
    const search = sectionText(container, 'Advanced search')
    expect(search).toContain('To go straight to Advanced search, press "Advanced" beside the search box instead of Enter.')
    expect(search).toContain('or "Title or notes" for words in either')
  })
  it('building: Planning extras and Building apps send people to App Builder, whose Guide holds the rest', () => {
    const { container } = render(<GuideView />)
    expect(sectionText(container, 'Planning extras')).toContain('"Sprint review so far in App Builder" on a plan you have not finished')
    expect(sectionText(container, 'Building apps')).toContain('App Builder, which you open from "All apps"')
    for (const gone of ['press "Start work"', 'Work to approve', '"Let Qwen edit"', 'Draft a spec card']) expect(container.textContent).not.toContain(gone)
  })
})
