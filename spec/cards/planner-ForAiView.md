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
- **sprint-pick**: the pages list has Plan a sprint, and the Focus plan fields name searchId and leftOut ("Sprint planning mode for iphone").
- **dev-areas**: the work order and Coding with AI paragraphs describe settings.devAreas and what the runner gives the agent ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner", "Build queue: the runner gives Claude every file attached to a task when it writes the cards").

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
- **task-images** ("Planner: show Claude's screenshots on a task"): the "Order, Done when, size and tokens" paragraph also describes a task's `attachments`, before its last sentence, as the test gives it: that the tool's `attachImage` call adds one and its `removeImage` call (the task's id and the image's id) takes one off, and that the person can do the same with Add image and Remove ("Planner: an Add image button in Task details that shrinks the image to fit", round 2).

- **structured-review** ("Planner: build reviews open as a short, structured page"): the work orders paragraph names the headings a build review needs, and says the person answers on the review page.
- **work-orders** ("Planner: a review page with a comment on each line"): last, after the file formats, `<h2>Work orders and the person's answers</h2>` and a `<p>` on the work order's fields, rounds and `submitDocument`, decisions that only Planner writes, each agent's copy, and the links `#/planner/waiting` and `#/planner/review/<task id>?doc=<document type>`.
- **agents** ("Planner: an Agents page with who does each role, and a Claude running low switch"): `PAGES` ends with `{ view: 'agents', name: 'Agents' }`; the last section ends with a paragraph starting `The Agents page` naming settings.agents and its parts, that only Planner writes them, and how to change each.
- **agents-can-change-files** ("Build queue: a build or fix never goes to an agent that cannot change files"): the Agents page paragraph says gemini cannot change files, so it is never used for build or fix, which wait for Claude while it is running low.
- **work-issue** ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): after the Agents paragraph, one starting `A runner that cannot reach`: the two ways to post, what the json block holds, and never to paste or ask for a token.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): the work orders paragraph says what Start work writes (the Agents page first choice for each role, nothing done yet, `startedAt`) and to press it only when the person asks.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the page calls the waiting page "Waiting for you", heads the work orders section "Work orders and the person's answers", and never names Ben.
- **on-test-site** ("Planner: tell me a build is ready only once it is on the test site, and still ship one I approve early"): the work orders paragraph says a build review shows on the Waiting for you page only once checks holds a passed one named on the test site, no older than the latest passing build or fix, and that a failed one says why the runner could not put it there.

- **coding** ("Planner: a setting that turns on coding with AI"): just before the Agents page paragraph, the paragraph: "All of this shows only while Coding with AI is on in Settings: settings.codingWithAi, true or false, left out until switched, when a file with a work order counts as on. While it is off, Planner hides the Agents page, Start work and work orders, Work to approve, Let Qwen edit and Let Gemini edit, and the Gemini branch review. Only the person switches it; an agent's copy never carries it."
- **qwen-tokens** ("Planner: show Qwen's tokens on a work order"): the work order paragraph lists a step's `claudeTokens and qwenTokens, the tokens that step spent, when it records them, with claudeInputTokens, claudeOutputTokens and claudeCacheReadTokens, Claude's tokens apart: claudeTokens is input plus output, cache reads left out` and the cost as `cost (claudeTokens, geminiTokens, qwenMinutes, qwenTokens)`; the Agents page paragraph names `claudeUsageLimit (the share of Claude's 5-hour or weekly limit, as a percentage, at which the runner counts Claude as running low; 80 when left out)` and no monthly cap.
- **select-page** ("Planner: bulk set Waiting for you from search results"; "Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): straight after the Change in bulk `<p>`, a `<p>` telling an assistant how to change several tasks without Gemini through Select tasks on a list and Select on Advanced search (`#/planner/advanced-search`): each task starts under Not decided, its Select button (named `Select:` and the title) puts it under Selected and Leave out under Not selected, Select all selects every task not yet decided; then Complete, Add to My Day, Move or Delete, or one field set on every selected task with the Field box, the box named after the field and Set field, which fields there are, and to do it only when the person asks. It is text, not a link, and the test holds its exact text. It no longer names Set waiting, Set priority or Add to plan.
- **day-allowance** ("Planner: allow Claude a share of its weekly limit each day"): the Agents page paragraph also names `claudeDayAllowance (date and percent: how much of Claude's weekly limit Claude may have used by the end of that day; on other days the runner uses the day of the week times 14%, Wednesday being day 1)` after claudeUsageLimit.
- **main-release** ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"): the Agents page paragraph also names `mainReleaseApprovedAt`.

## Out of scope
Anything interactive besides the links.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      <p>To change several tasks at once without Gemini, press Select tasks in a list's List options, or Select on Advanced search (#/planner/advanced-search). Tick the tasks, then press Complete, Add to My Day, Move or Delete; with the planning extras on, Set priority and Add to plan are there too. To set or clear Waiting for you on all of them, choose Plan to approve, Build to check or Nothing in the Waiting for you box and press Set waiting. Do this only when the person asks.</p>
=======
      <p>To change several tasks at once without Gemini, press Select tasks in a list's List options, or Select on Advanced search (#/planner/advanced-search). Each task starts under Not decided: press its Select button (named Select: and the task's title) to put it under Selected, or Leave out to put it under Not selected; Select all selects every task not yet decided. Then press Complete, Add to My Day, Move or Delete, or set one field on every selected task: choose the field in the Field box, choose or type its value in the box named after the field (a blank box clears it), and press Set field. The fields are Due date, Starred, Waiting for you and the custom fields, with Priority, Focus plan and Size when the planning extras are on. Do this only when the person asks.</p>
>>>>>>> REPLACE
```
