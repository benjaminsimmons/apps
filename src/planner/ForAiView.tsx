import type { JSX } from 'react'
import { CSV_HEADER } from './transfer.ts'

export const PAGES: { view: string; name: string }[] = [
  { view: 'my-day', name: 'My Day' },
  { view: 'important', name: 'Important' },
  { view: 'planned', name: 'Planned' },
  { view: 'summary', name: 'Summary (plain text)' },
  { view: 'transfer', name: 'Import and export' },
  { view: 'settings', name: 'Settings' },
  { view: 'guide', name: 'Guide' },
  { view: 'how-it-works', name: 'How it works' },
  { view: 'focus', name: 'Focus plans (when planning extras are on)' },
  { view: 'bulk', name: 'Change in bulk (with a Gemini key)' },
]

/** App Builder's pages, which work on the same tasks. */
export const BUILDER_PAGES: { view: string; name: string }[] = [
  { view: 'waiting', name: 'Waiting for you: work to approve, work that stopped, release to main, what is being worked on, tasks taken out of the build queue, and tasks with waiting set' },
  { view: 'agents', name: 'Agents' },
  { view: 'sprints', name: 'Sprints (add /<plan id> for one sprint, and ?tab=choose, progress or review)' },
  { view: 'settings', name: 'Settings' },
  { view: 'guide', name: 'Guide' },
]

export function ForAiView(props: { appUrl: string }): JSX.Element {
  const { appUrl } = props
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Planner: notes for AI assistants</h1>
      <p>This page tells an AI assistant how to use Planner through its screens, on behalf of the person using it. Use only the screens. Do not change settings unless the person asks.</p>

      <h2>Pages</h2>
      <ul>
        {PAGES.map((page) => (
          <li key={page.view}>
            <a href={appUrl + '#/planner/' + page.view}>{page.name}</a>
          </li>
        ))}
      </ul>
      <p>Building software with AI agents is in another app, App Builder, over the same file. It is part of Planner's own code, so where this page says only Planner writes something, App Builder can too. Its pages:</p>
      <ul>
        {BUILDER_PAGES.map((page) => (
          <li key={page.view}>
            <a href={appUrl + '#/builder/' + page.view}>{page.name}</a>
          </li>
        ))}
      </ul>
      <p>To search, open {appUrl + '#/planner/search?q='} followed by the words.</p>
      <p>To change many tasks or lists at once from a request in plain words, open Change in bulk. It works only when the person has saved their own Gemini key in Settings. Type the request in the "What should change?" box and press Ask Gemini. Nothing changes yet: Gemini's suggested changes are listed with tick boxes, and deletions start unticked. Untick any change the person does not want, then press Make these changes. Undo puts the last bulk change back.</p>
      <p>To change several tasks at once without Gemini, press Select tasks in a list's List options, or Select on Advanced search (#/planner/advanced-search). Each task starts under Not decided: press its Select button (named Select: and the task's title) to put it under Selected, or Leave out to put it under Not selected; Select all selects every task not yet decided. Then press Complete, Add to My Day, Move or Delete, or set one field on every selected task: choose the field in the Field box, choose or type its value in the box named after the field (a blank box clears it), and press Set field. The fields are Due date, Starred, Waiting for you and the custom fields, with Priority, Focus plan and Size when the planning extras are on. Do this only when the person asks.</p>
      <p>To open Advanced search with a search already started, open {appUrl + '#/planner/advanced-search?q='} followed by the words, and add &amp;lists= and list ids separated by commas to search only those lists; leave either out. It starts with the conditions Title or notes contains the words and List is any of those lists, which can be changed on the page like any others.</p>

      <h2>Adding tasks</h2>
      <p>Open Import and export, paste the tasks into the "Tasks to import" box, check the preview, and press the Import button. To add one task, type it in the "Add a task" box on My Day, Important, Planned or any list and press Enter; choose Repeat beside it first for a repeating task. To give a task a size or token amounts on screen, the person must first tick "Show areas, priorities and Focus plans" in Settings; then Size, Tokens (estimate) and Tokens (actual) appear in the task's details. Tokens can be typed as 200k or 1.5M.</p>
      <p>In the "Add a task" box, a day, time or repeat at the end of the words, such as Friday 3pm or every Monday, becomes the task's due date, reminder and repeat and is left out of its name; a line under the box says what was read. If those words belong in the name, press "Keep the words as typed" before adding.</p>

      <h2>Paste format</h2>
      <p>Either one task per line, or rows with a header row. Columns, in any order: Title, List, Due, Notes, Important, Done, Steps. Dates are YYYY-MM-DD or DD/MM/YYYY. Important and Done take yes or no. Steps holds a task's steps separated by semicolons, each started with [x] when done, as in the spreadsheet download: [x] Passport; [ ] Phone charger. A list that does not exist yet is created.</p>
      <pre>
        {`Title,List,Due,Notes,Important,Done
Pay the water bill,Home,2027-03-14,Check the amount first,yes,no
Book a dentist visit,Health,,,no,no`}
      </pre>

      <h2>Backups and spreadsheets</h2>
      <p>{'Download backup saves a JSON file (version 1, with lists, tasks, areas, plans and custom fields). Download spreadsheet saves a CSV file with these columns: ' + CSV_HEADER.join(', ') + '.'} After them comes one column for each custom field, named as the field.</p>
      <p>{'Export this list, in a list\'s List options, saves a backup file of that list alone, named planner-list-<name>-<day>.json: the list, every task in it (done ones too) with notes, steps and field values, its area, the focus plans its tasks use and the custom fields, with settings left plain. On a phone it opens the share sheet instead of downloading, unless documents of finished AI work must be read first. Restoring it adds the list and its tasks to another Planner.'}</p>

      <h2>Order, Done when, size and tokens</h2>
      <p>A task in the backup file can also have rank, a number that sets its place in its list (lower comes first; the person sets it on a list page by dragging a task onto another, or with the up and down buttons if Settings shows them); doneWhen, the "Done when" text in task details; estimate, its size, which is H (more than four hours), M (one to four hours) or L (under an hour); tokenEstimate, the AI tokens it is expected to use; and tokensActual, the AI tokens it really used; specCards, the names of its spec cards in spec/cards/, one per line, and branch, the git branch its work is on, which link into the GitHub repository in settings.repo (owner/name for GitHub, or dev.azure.com/&lt;organisation&gt;/&lt;project&gt;/_git/&lt;repository&gt; for Azure DevOps); and importantRank, its place in Important (set there by dragging), which is separate from its place in its own list. Both token fields are whole numbers of 0 or more, such as 200000. A task can also have waiting: plan when a plan waits for the person to approve it, build when a build waits for them to check it; left out when nothing waits. The person answers on App Builder's Waiting for you page (#/builder/waiting): Approve takes it off, and Ask for changes takes it off and adds a line dated that day to notes, "Changes asked for: " and what to change. A task can also have layoutId, the id of a task layout it uses in place of its list's; left out to use the list's. A task can also have attachments: images such as Claude's before and after screenshots, oldest first, each with id, kind (image), data (a PNG or JPEG data URL of at most 80 KB, 81,920 characters), caption ('' for none) and at (when it was added). Task details shows them as thumbnails that open full size. Add one with the tool's attachImage call, which shrinks the image to fit, and take one off with removeImage, given the task's id and the image's id; the person can also add one with Add image and take one off with Remove. Leave out any of these a task does not have.</p>

      <h2>Custom fields</h2>
      <p>The person's own fields are in fields in the backup file, left out when there are none. Each has id, updatedAt, name, type (text, number, date, choice for a drop-down, check for a check box, or link for a web address, http or https, or a claude:// link that opens the Claude app, or attachment for files kept in a folder for each task), options (a drop-down's options) and rank (its place, lower comes first). A task's values are in its custom, an object from a field's id to its value: text, a number, a date as YYYY-MM-DD, one of the options, true for a ticked box, or for an attachment field the task's folder: its Google Drive link, or its path in the folder the person chose. The files themselves are not in the backup: they are in that folder, inside Planner attachments (test-Planner attachments in the test version), named with the task's title, cleaned and cut to 60 characters, and its id in brackets; a path starts with the chosen folder's name. Planner sets this value itself when files are attached, so never write it. Leave a value out when there is none. A field with deleted true is hidden, and its values stay. A task layout shows the fields in its fields, in that order, after the title; a custom field is custom: followed by its id.</p>

      <h2>Saved searches</h2>
      <p>Saved advanced searches are in searches in the backup file, left out when there are none. Each has id, updatedAt, name, done (open, done or all) and groups: a list of groups, each a list of conditions; a task matches when it matches every condition of any group. It may have show (list or grid) and layoutId (the layout whose fields the grid shows). A condition has id and field (title, notes, words, doneWhen, steps, list, area, focus, priority, due, completed, important, or custom: followed by a field's id; words tests the title and the notes together), then one of: text (contains), from and to (between, as YYYY-MM-DD days or numbers; either may be blank), values (any of: list, area or plan ids; high, medium, low or blank for priority; or a drop-down's options) or yes (true or false).</p>

      <h2>List order and Focus plan lists</h2>
      <p>A list can have rank too, a number that sets its place in the menu (lower comes first; lists without one come after). The person can also drag lists into order in the menu, which sets the same rank. A list can have sort too: due, importance, title, added, priority, focus, or custom: followed by a custom field's id (text, number, date, drop-down or check box), or null for the person's own order; sortReverse true runs it the other way, with tasks that have no value still last. A list can have colour too: blue, green, amber, red, purple, teal or pink, or null for none; it tints the list's page and its icon in the menu. A list can have show too: grid shows its open tasks as a table with a column for each field of its layout; left out for the usual list. While it has one, the list page shows its tasks in that order and ignores their rank, so set sort to null before putting tasks in order by rank. A Focus plan can have listId, the id of the list it is the plan for; the Focus page shows that list's name. A Focus plan can also have searchId, the saved search the Choose tasks tab of App Builder's Sprints page (#/builder/sprints/&lt;plan id&gt;?tab=choose) chooses from, and leftOut, the ids of the tasks the person put in Not in sprint; change them only when the person asks. Which tasks are in a plan is still set by each task's focusId.</p>

      <h2>Your own fields and changes to the file</h2>
      <p>Fields Planner does not know are kept as they are when it saves, so you can add your own. When the saved file changes, Planner shows the change within a minute, or as soon as the person comes back to the page; no reload is needed. To see it at once, press Sync at the top of the page: it says Updated or Up to date. If the person pressed Let Claude edit in Settings, work in your own copy instead: the file planner-claude.json beside theirs (in Google Drive it is named with their address, ending -planner-claude.json). Read their file but never write it. Save the whole data, with your changes, to your copy, rewriting that file in place rather than deleting or replacing it, because Planner can only read a file it made. Planner merges your copy in, the most recent change winning.</p>

      <h2>Claude's tool and skill</h2>
      <p>Claude can change Planner for the person through its own copy, with Planner's own code. This tool and skill match this version of Planner. Settings, task layouts and saved searches stay the person's own: Claude proposes a change to one with the propose call, and the person accepts or dismisses it in Settings, under Proposed changes.</p>
      <ul>
        <li><a href={appUrl + 'claude/planner-edit.mjs'} download>Download the tool (planner-edit.mjs)</a></li>
        <li><a href={appUrl + 'claude/SKILL.md'} download>Download the skill (SKILL.md)</a></li>
        <li><a href={appUrl + 'claude/workflow/SKILL.md'} download>Download the way of working with Claude (workflow/SKILL.md, the planner-workflow skill)</a></li>
      </ul>
      <ol>
        <li>In Planner's Settings, press Let Claude edit (not needed for a cloud session).</li>
        <li>Saving to a folder: give Claude that folder.</li>
        <li>Saving to Google Drive: install Google Drive for desktop, so Claude can rewrite its copy in place, and connect Claude's Google Drive connector, so it reads the latest version of the person's file.</li>
        <li>Claude in a cloud session, which cannot write the person's Drive files: keep the copy as planner-cloud.json at the top of a private GitHub repository, read the person's file through the Google Drive connector, write the copy with the tool as Claude's copy (the first write makes the file), and push it to the repository's default branch. The person enters the repository and a read-only token under Claude in the cloud in Settings.</li>
        <li>Put the skill in Claude's skills folder (for Claude Code, ~/.claude/skills/planner-edit/SKILL.md), and the tool where Claude can run it with Node 22 or later.</li>
      </ol>

      <h2>File formats</h2>
      <p>Each app's backup and import file follows a published JSON Schema. Write files to it and the app restores them:</p>
      <ul>
        <li><a href={appUrl + 'schemas/planner.schema.json'} target="_blank" rel="noreferrer">Planner</a></li>
        <li><a href={appUrl + 'schemas/trip.schema.json'} target="_blank" rel="noreferrer">Trip planner</a></li>
        <li><a href={appUrl + 'schemas/menu.schema.json'} target="_blank" rel="noreferrer">Menu planner</a></li>
        <li><a href={appUrl + 'schemas/exercise.schema.json'} target="_blank" rel="noreferrer">Exercise planner</a></li>
        <li><a href={appUrl + 'schemas/retirement.schema.json'} target="_blank" rel="noreferrer">Retirement planner</a></li>
      </ul>

      <h2>Work orders and the person's answers</h2>
      <p>A task can also have work, its work order: roles (who does cards, build, test, fix and review), steps (each with role, agent, attempts, minutes, result passed, failed or handed off, and at, and claudeTokens, geminiTokens and qwenTokens, the tokens that step spent, when it records them, with claudeInputTokens, claudeOutputTokens and claudeCacheReadTokens, Claude's tokens apart: claudeTokens is input plus output, cache reads left out), checks (name, passed, output, at), cost (claudeTokens, geminiTokens, qwenMinutes, qwenTokens) and documents (type plan, cards, build review, walkthrough or result, with round, body, submittedAt and by). cards is the brief: one page that starts # Brief and has a Done when heading, and the app calls that role Writing the brief. The shape is in spec/work-order.md in the repository. A sent document is never edited: send a correction as the next round, with the tool's submitDocument call, which refuses a document that is over its word limit or is missing a heading, and says which. Its stage is worked out from work and the person's decisions, never stored. Decisions are written only by Planner when the person presses a button, each tied to the exact text by a fingerprint; never write one, and the tool refuses a copy that holds one. About a day after a task is finished, Planner moves its documents' text to a file for that task, planner-finished-work-&lt;task id&gt;.json, beside the person's file (in Drive, with the same start to its name): the document's body is then empty and it has moved, with the text's fingerprint, the document's name and the taskId whose file has it. That file holds version, taskId, title and documents, each with type, round, body, submittedAt, by and fingerprint. The text comes back to the task if it is opened again. Never write those files, and leave a moved document as it is. Each agent works in its own copy, planner-&lt;agent&gt;.json (planner-claude.json, planner-qwen.json, planner-gemini.json). A build review shows on App Builder's Waiting for you page only once checks holds a passed one named on the test site, no older than the latest passing build or fix; a failed one with that name says why the runner could not put it there. App Builder's Waiting for you page (#/builder/waiting) lists what waits, and the person answers on the review page, #/builder/review/&lt;task id&gt;?doc=&lt;document type&gt;. Write a build review in Markdown with these headings, so that page can lay it out: Summary (one or two sentences), Recommendation (starting Approve or Send back), Check before you answer (at most three bullets), What was built (one bullet per file) and Details. A round after the person sent one back starts with two more: What you asked for (a bullet for each point, starting Done: or Not done:) and What changed (one sentence). A work order starts when the person presses "Start work" in Task details in App Builder, or "Start work" or "Start work on all" on the Sprints page, for an open task or each open task in a development area with none: it has the Agents page's first choice for each role, no steps, checks or documents, and startedAt, the time it was written. Press either only when the person asks. Its queue (out, true or false, and at, when it was pressed) says whether the person took the task out of the build queue: while out is true the runner takes no step of it. "Take out of the queue" on App Builder's Waiting for you page writes it, and "Start work" on that task, there, in Task details or on the Sprints page, puts it back with the steps and documents it had; "Start work on all" leaves such tasks out. The latest press wins. Only the person presses either, and setWork ignores a queue sent to it. When no agent is left for the next step, checks holds one named stopped whose output says why, and the task shows under Stopped on App Builder's Waiting for you page; Try again there writes triedAgainAt, and only the tries after it count. Only the person presses it. Being worked on, lower on that page, lists each task an agent has next, with its step, the agent and when its last step finished; it is worked out, never stored. Tasks taken out of the queue are left out of it and listed below it, under Taken out of the queue, while there are any. The runner gives the agent the task's title, notes and steps, and copies the task's attached files (its images and its attachment folder) into .work-attachments in the checkout, never committed.</p>
      <p>All of this shows only while Coding with AI is on in App Builder's Settings: settings.codingWithAi, true or false, left out until switched, when a file with a work order counts as on. While it is off, App Builder's Agents page says only that it is off, its Waiting for you page lists only the tasks with waiting set, and it hides Start work and work orders, Work to approve, Stopped, Being worked on and Taken out of the queue, Let Qwen edit and Let Gemini edit, and the Gemini branch review, and Planner hides a task's stage and its link to App Builder. Only the person switches it; an agent's copy never carries it. settings.devAreas holds the ids of the areas whose tasks are development work: only their tasks show Start work, and the runner leaves work orders on other tasks alone. It is left out until chosen, when every area counts. Once chosen, and with settings.extras true, those areas' lists and tasks show in App Builder and not in Planner's menu, My Day, Important, Planned, Summary or Focus plans, though search and exports still hold them. Only Planner writes it; an agent's copy never carries it.</p>
      <p>App Builder's Agents page (#/builder/agents) holds the settings every runner reads from the person's file: settings.agents, with roles (for each role, the agents tried in order; gemini cannot change files, so it is never used for build or fix, which wait for Claude while it is running low), claudeRunningLow, paused, waitingLimit and claudeUsageLimit (the share of Claude's 5-hour or weekly limit, as a percentage, at which the runner counts Claude as running low; 80 when left out) and claudeDayAllowance (date and percent: how much of Claude's weekly limit Claude may have used by the end of that day; on other days the runner uses the day of Claude's week times 14%, day 1 starting at its weekly reset, Wednesday 05:00 UTC) and mainReleaseApprovedAt (when the person approved releasing to main, from Release to main on App Builder's Waiting for you; the runner releases once per approval). Only Planner writes them, never an agent's copy. Change them only when the person asks: choose a role's first choice in its "First choice for" box, tick "Claude running low", press "Pause all new work" or "Resume", or type a number and press its Save button.</p>
      <p>A runner that cannot reach the person's files reads a task's work order from a GitHub issue. Task details in App Builder offers "Open it as a new GitHub issue" (the person submits it in GitHub) and "Post as a GitHub issue" (with a token the person pastes for that one post). The issue body holds one fenced json block: task (the exact title), work, and the task's notes, specCards and decisions when it has them. Never paste or ask for a token yourself: posting with one is the person's step.</p>
      <h2>Sprints</h2>
      <p>A sprint is a Focus plan that shows on App Builder's Sprints page (#/builder/sprints/&lt;plan id&gt;) and not in Planner: one with sprint true, which the New sprint button there sets, and App Builder too when a sprint's last development task leaves it, or one with a task in a development area. Its Review tab, at ?tab=review, lists the sprint's done tasks, earliest completed first, each with its release note, then what carried over (for a sprint not finished yet, its tasks still to do). A task can have releaseNote, one sentence on what it changed for the people who use it, at most 500 characters; leave it out when there is none. The person can also write one on that tab, under each task. Finishing a plan writes carried on it: the ids of the tasks still open then, which leave the plan, added to any it carried before. Only Planner writes carried; never write it yourself. A finished plan without carried was finished before Planner kept it.</p>
    </section>
  )
}
