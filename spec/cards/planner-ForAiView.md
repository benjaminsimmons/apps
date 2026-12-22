# planner ForAiView.tsx

**File:** `src/planner/ForAiView.tsx`
**Tests:** `tests/planner-ForAiView.test.tsx`
**Depends on:** `src/planner/transfer.ts`

## Purpose
A plain page for AI assistants (such as Claude in Chrome) that use Planner through its screens on a person's behalf,
or that write its saved file: where each page is, how to add tasks, the import and export formats, and the fields the file can hold.

## Interface
```ts
import type { JSX } from 'react'

export const PAGES: { view: string; name: string }[]

export function ForAiView(props: { appUrl: string }): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Planner: notes for AI assistants` and a `<p>` reading `This page tells an AI assistant how to use Planner through its screens, on behalf of the person using it. Use only the screens. Do not change settings unless the person asks.`
- **pages**: `PAGES` is, in order: `my-day` `My Day`, `important` `Important`, `planned` `Planned`, `summary` `Summary (plain text)`, `transfer` `Import and export`, `settings` `Settings`, `guide` `Guide`, `how-it-works` `How it works`, `focus` `Focus plans (when planning extras are on)`, `bulk` `Change in bulk (with a Gemini key)`. Under `<h2>` reading `Pages`, a `<ul>` with one link per page, its text the name and its `href` `appUrl + '#/planner/' + view`. After the list, a `<p>` reading `To search, open ` + `appUrl + '#/planner/search?q='` + ` followed by the words.`
- **adding**: `<h2>` reading `Adding tasks`, then a `<p>` reading `Open Import and export, paste the tasks into the "Tasks to import" box, check the preview, and press the Import button. To add one task, type it in the "Add a task" box on My Day, Important, Planned or any list and press Enter; choose Repeat beside it first for a repeating task. To give a task a size or token amounts on screen, the person must first tick "Show areas, priorities and Focus plans" in Settings; then Size, Tokens (estimate) and Tokens (actual) appear in the task's details. Tokens can be typed as 200k or 1.5M.`
- **paste-format**: `<h2>` reading `Paste format`, a `<p>` reading `Either one task per line, or rows with a header row. Columns, in any order: Title, List, Due, Notes, Important, Done, Steps. Dates are YYYY-MM-DD or DD/MM/YYYY. Important and Done take yes or no. Steps holds a task's steps separated by semicolons, each started with [x] when done, as in the spreadsheet download: [x] Passport; [ ] Phone charger. A list that does not exist yet is created.`, then a `<pre>` with exactly these three lines:
  `Title,List,Due,Notes,Important,Done`
  `Pay the water bill,Home,2027-03-14,Check the amount first,yes,no`
  `Book a dentist visit,Health,,,no,no`
- **export-format**: `<h2>` reading `Backups and spreadsheets`, then a `<p>` reading `Download backup saves a JSON file (version 1, with lists, tasks, areas and plans). Download spreadsheet saves a CSV file with these columns: ` + `CSV_HEADER.join(', ')` + `.`. The paragraph ends with a full stop after the last column name, written exactly as `<p>{'Download backup saves a JSON file (version 1, with lists, tasks, areas and plans). Download spreadsheet saves a CSV file with these columns: ' + CSV_HEADER.join(', ') + '.'}</p>`
- **file-fields**: before Claude's tool and skill, three headings, each followed by one `<p>`, in this order:
  `<h2>` reading `Order, Done when, size and tokens`, then a `<p>` reading `A task in the backup file can also have rank, a number that sets its place in its list (lower comes first; the person sets it on a list page by dragging a task onto another, or with the up and down buttons if Settings shows them); doneWhen, the "Done when" text in task details; estimate, its size, which is H (more than four hours), M (one to four hours) or L (under an hour); tokenEstimate, the AI tokens it is expected to use; and tokensActual, the AI tokens it really used; specCards, the names of its spec cards in spec/cards/, one per line, and branch, the git branch its work is on, which link into the GitHub repository in settings.repo (owner/name); and importantRank, its place in Important (set there by dragging), which is separate from its place in its own list. Both token fields are whole numbers of 0 or more, such as 200000. Leave out any of these a task does not have.`
  `<h2>` reading `List order and Focus plan lists`, then a `<p>` reading `A list can have rank too, a number that sets its place in the menu (lower comes first; lists without one come after). The person can also drag lists into order in the menu, which sets the same rank. A list can have sort too: due, importance, title, added, priority, focus, or custom: followed by a custom field's id (text, number, date, drop-down or check box), or null for the person's own order; sortReverse true runs it the other way, with tasks that have no value still last. While it has one, the list page shows its tasks in that order and ignores their rank, so set sort to null before putting tasks in order by rank. A Focus plan can have listId, the id of the list it is the plan for; the Focus page shows that list's name. Which tasks are in a plan is still set by each task's focusId.`
  `<h2>` reading `Your own fields and changes to the file`, then a `<p>` reading `Fields Planner does not know are kept as they are when it saves, so you can add your own. When the saved file changes, Planner shows the change within a minute, or as soon as the person comes back to the page; no reload is needed. To see it at once, press Refresh at the top of the page: it says Updated, Up to date or Could not read the file. If the person pressed Let Claude edit in Settings, work in your own copy instead: the file planner-claude.json beside theirs (in Google Drive it is named with their address, ending -planner-claude.json). Read their file but never write it. Save the whole data, with your changes, to your copy, rewriting that file in place rather than deleting or replacing it, because Planner can only read a file it made. Planner merges your copy in, the most recent change winning.`
- **claude-tools**: after the three file-fields headings and before File formats, `<h2>` reading `Claude's tool and skill`, then a `<p>` reading `Claude can change Planner for the person through its own copy, with Planner's own code. This tool and skill match this version of Planner. Settings, task layouts and saved searches stay the person's own: Claude proposes a change to one with the propose call, and the person accepts or dismisses it in Settings, under Changes Claude proposes.`, then a `<ul>` of two links, each with a `download` attribute (no value) and no `target`: `Download the tool (planner-edit.mjs)` (`appUrl + 'claude/planner-edit.mjs'`) and `Download the skill (SKILL.md)` (`appUrl + 'claude/SKILL.md'`), and `Download the way of working with Claude (workflow/SKILL.md, the planner-workflow skill)` (`appUrl + 'claude/workflow/SKILL.md'`, "Planner: publish the way of working with Claude in each release"), each with `download`. Then an `<ol>` of four steps, in this order:
  `In Planner's Settings, press Let Claude edit.`
  `Saving to a folder: give Claude that folder.`
  `Saving to Google Drive: install Google Drive for desktop, so Claude can rewrite its copy in place, and connect Claude's Google Drive connector, so it reads the latest version of the person's file.`
  `Put the skill in Claude's skills folder (for Claude Code, ~/.claude/skills/planner-edit/SKILL.md), and the tool where Claude can run it with Node 22 or later.`
- **schemas**: last, `<h2>` reading `File formats`, a `<p>` reading `Each app's backup and import file follows a published JSON Schema. Write files to it and the app restores them:`, then a `<ul>` of four links, each with `target="_blank"` and `rel="noreferrer"`, in this order: `Planner` (`appUrl + 'schemas/planner.schema.json'`), `Trip planner` (`appUrl + 'schemas/trip.schema.json'`), `Menu planner` (`appUrl + 'schemas/menu.schema.json'`), `Exercise planner` (`appUrl + 'schemas/exercise.schema.json'`).
- **custom-fields**: a `Custom fields` section before `List order and Focus plan lists`; the test holds its exact text.
- **bulk-page**: straight after the search `<p>`, a `<p>` telling an assistant how to use the Change in bulk page; the test holds its exact text.
- **code-fields** ("Planner: link a task's spec cards and branch"): the task fields paragraph names `specCards` and `branch` and `settings.repo`, exactly as the Exact code has it.
- **list-show** ("Grid view should be available on all lists"): the list paragraph says a list can have `show`: `grid` shows its open tasks as a table with a column for each field of its layout; left out for the usual list.
- **waiting** ("Show what Claude is waiting for me to review and approve"): the Order, Done when, size and tokens paragraph says a task can have `waiting`, `plan` or `build`, what the Waiting for you page's two answers do, and the note line they add.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): the Order, Done when, size and tokens paragraph says a task can have `layoutId`, used in place of its list's layout.
- **export** ("Export a list to json to email its details"): under Backups and spreadsheets, a second paragraph says what Export this list saves (one list's backup file, its name, its contents and plain settings), that a phone gets the share sheet, and that restoring it adds the list.

## Shape
The paste example keeps its line breaks only as one template string inside the `<pre>`, exactly:
```tsx
      <pre>
        {`Title,List,Due,Notes,Important,Done
Pay the water bill,Home,2027-03-14,Check the amount first,yes,no
Book a dentist visit,Health,,,no,no`}
      </pre>
```
Plain text lines inside `<pre>` lose their breaks in JSX, so never write them without the `{`...`}` around them.
- **attachment-field**: the Custom fields paragraph names the `attachment` type and says its value is the task's folder (Drive link or path) that the files are not in the backup, where the folder is and how it is named, and that an AI never writes the value.
- **task-images** ("Planner: show Claude's screenshots on a task"): the "Order, Done when, size and tokens" paragraph also describes a task's `attachments`, before its last sentence, as the test gives it.

- **work-orders** ("Planner: a review page with a comment on each line"): last, after the file formats, `<h2>Work orders and the person's answers</h2>` and a `<p>` on the work order's fields, rounds and `submitDocument`, decisions that only Planner writes, each agent's copy, and the links `#/planner/waiting` and `#/planner/review/<task id>?doc=<document type>`.
- **agents** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `PAGES` ends with `{ view: 'agents', name: 'Agents' }`; the last section ends with a paragraph starting `The Agents page` naming settings.agents and its parts, that only Planner writes them, and how to change each.
- **work-issue** ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): after the Agents paragraph, one starting `A runner that cannot reach`: the two ways to post, what the json block holds, and never to paste or ask for a token.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): the work orders paragraph says what Start work writes (the Agents page first choice for each role, nothing done yet, `startedAt`) and to press it only when the person asks.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the page calls the waiting page "Waiting for you", heads the work orders section "Work orders and the person's answers", and never names Ben.

- **coding** ("Planner: a setting that turns on coding with AI"): just before the Agents page paragraph, the paragraph: "All of this shows only while Coding with AI is on in Settings: settings.codingWithAi, true or false, left out until switched, when a file with a work order counts as on. While it is off, Planner hides the Agents page, Start work and work orders, Work to approve, Let Qwen edit and Let Gemini edit, and the Gemini branch review. Only the person switches it; an agent's copy never carries it."
- **qwen-tokens** ("Planner: show Qwen's tokens on a work order"): the work order paragraph lists a step's `claudeTokens and qwenTokens, the tokens that step spent, when it records them` and the cost as `cost (claudeTokens, geminiTokens, qwenMinutes, qwenTokens)`; the Agents page paragraph names `claudeUsageLimit (the share of Claude's 5-hour or weekly limit, as a percentage, at which the runner counts Claude as running low; 80 when left out)` and no monthly cap.

## Out of scope
Anything interactive besides the links.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      <p>A task can also have work, its work order: roles (who does cards, build, test, fix and review), steps (each with role, agent, attempts, minutes, result passed, failed or handed off, and at), checks (name, passed, output, at), cost (claudeTokens, geminiTokens, qwenMinutes) and documents (type plan, cards, build review, walkthrough or result, with round, body, submittedAt and by). The shape is in spec/work-order.md in the repository. A sent document is never edited: send a correction as the next round, with the tool's submitDocument call. Its stage is worked out from work and the person's decisions, never stored. Decisions are written only by Planner when the person presses a button, each tied to the exact text by a fingerprint; never write one, and the tool refuses a copy that holds one. Each agent works in its own copy, planner-&lt;agent&gt;.json (planner-claude.json, planner-qwen.json, planner-gemini.json). The person answers on the Waiting for you page (#/planner/waiting), or line by line on the review page, #/planner/review/&lt;task id&gt;?doc=&lt;document type&gt;. A work order starts when the person presses "Start work" in Task details, or "Start work on" on a Focus plan, for each open task with none: it has the Agents page's first choice for each role, no steps, checks or documents, and startedAt, the time it was written. Press either only when the person asks.</p>
=======
      <p>A task can also have work, its work order: roles (who does cards, build, test, fix and review), steps (each with role, agent, attempts, minutes, result passed, failed or handed off, and at, and claudeTokens and qwenTokens, the tokens that step spent, when it records them), checks (name, passed, output, at), cost (claudeTokens, geminiTokens, qwenMinutes, qwenTokens) and documents (type plan, cards, build review, walkthrough or result, with round, body, submittedAt and by). The shape is in spec/work-order.md in the repository. A sent document is never edited: send a correction as the next round, with the tool's submitDocument call. Its stage is worked out from work and the person's decisions, never stored. Decisions are written only by Planner when the person presses a button, each tied to the exact text by a fingerprint; never write one, and the tool refuses a copy that holds one. Each agent works in its own copy, planner-&lt;agent&gt;.json (planner-claude.json, planner-qwen.json, planner-gemini.json). The person answers on the Waiting for you page (#/planner/waiting), or line by line on the review page, #/planner/review/&lt;task id&gt;?doc=&lt;document type&gt;. A work order starts when the person presses "Start work" in Task details, or "Start work on" on a Focus plan, for each open task with none: it has the Agents page's first choice for each role, no steps, checks or documents, and startedAt, the time it was written. Press either only when the person asks.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>The Agents page (#/planner/agents) holds the settings every runner reads from the person's file: settings.agents, with roles (for each role, the agents tried in order), claudeRunningLow, paused, waitingLimit and claudeMonthlyCap. Only Planner writes them, never an agent's copy. Change them only when the person asks: choose a role's first choice in its "First choice for" box, tick "Claude running low", press "Pause all new work" or "Resume", or type a number and press its Save button.</p>
=======
      <p>The Agents page (#/planner/agents) holds the settings every runner reads from the person's file: settings.agents, with roles (for each role, the agents tried in order), claudeRunningLow, paused, waitingLimit and claudeUsageLimit (the share of Claude's 5-hour or weekly limit, as a percentage, at which the runner counts Claude as running low; 80 when left out). Only Planner writes them, never an agent's copy. Change them only when the person asks: choose a role's first choice in its "First choice for" box, tick "Claude running low", press "Pause all new work" or "Resume", or type a number and press its Save button.</p>
>>>>>>> REPLACE
```
