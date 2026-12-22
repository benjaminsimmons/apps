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
- **waiting** ("Show what Claude is waiting for me to review and approve"): the Order, Done when, size and tokens paragraph says a task can have `waiting`, `plan` or `build`, what the Waiting for Ben page's two answers do, and the note line they add.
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

## Out of scope
Anything interactive besides the links.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
      <p>To search, open {appUrl + '#/planner/search?q='} followed by the words.</p>
      <p>To change many tasks or lists at once from a request in plain words, open Change in bulk. It works only when the person has saved their own Gemini key in Settings. Type the request in the "What should change?" box and press Ask Gemini. Nothing changes yet: Gemini's suggested changes are listed with tick boxes, and deletions start unticked. Untick any change the person does not want, then press Make these changes. Undo puts the last bulk change back.</p>

      <h2>Adding tasks</h2>
      <p>Open Import and export, paste the tasks into the "Tasks to import" box, check the preview, and press the Import button. To add one task, type it in the "Add a task" box on My Day, Important, Planned or any list and press Enter; choose Repeat beside it first for a repeating task. To give a task a size or token amounts on screen, the person must first tick "Show areas, priorities and Focus plans" in Settings; then Size, Tokens (estimate) and Tokens (actual) appear in the task's details. Tokens can be typed as 200k or 1.5M.</p>

      <h2>Paste format</h2>
      <p>Either one task per line, or rows with a header row. Columns, in any order: Title, List, Due, Notes, Important, Done, Steps. Dates are YYYY-MM-DD or DD/MM/YYYY. Important and Done take yes or no. Steps holds a task's steps separated by semicolons, each started with [x] when done, as in the spreadsheet download: [x] Passport; [ ] Phone charger. A list that does not exist yet is created.</p>
      <pre>
        {`Title,List,Due,Notes,Important,Done
Pay the water bill,Home,2027-03-14,Check the amount first,yes,no
Book a dentist visit,Health,,,no,no`}
      </pre>

      <h2>Backups and spreadsheets</h2>
      <p>{'Download backup saves a JSON file (version 1, with lists, tasks, areas, plans and custom fields). Download spreadsheet saves a CSV file with these columns: ' + CSV_HEADER.join(', ') + '.'} After them comes one column for each custom field, named as the field.</p>
      <p>{'Export this list, in a list\'s List options, saves a backup file of that list alone, named planner-list-<name>-<day>.json: the list, every task in it (done ones too) with notes, steps and field values, its area, the focus plans its tasks use and the custom fields, with settings left plain. On a phone it opens the share sheet instead of downloading. Restoring it adds the list and its tasks to another Planner.'}</p>

      <h2>Order, Done when, size and tokens</h2>
      <p>A task in the backup file can also have rank, a number that sets its place in its list (lower comes first; the person sets it on a list page by dragging a task onto another, or with the up and down buttons if Settings shows them); doneWhen, the "Done when" text in task details; estimate, its size, which is H (more than four hours), M (one to four hours) or L (under an hour); tokenEstimate, the AI tokens it is expected to use; and tokensActual, the AI tokens it really used; specCards, the names of its spec cards in spec/cards/, one per line, and branch, the git branch its work is on, which link into the GitHub repository in settings.repo (owner/name for GitHub, or dev.azure.com/&lt;organisation&gt;/&lt;project&gt;/_git/&lt;repository&gt; for Azure DevOps); and importantRank, its place in Important (set there by dragging), which is separate from its place in its own list. Both token fields are whole numbers of 0 or more, such as 200000. A task can also have waiting: plan when a plan waits for the person to approve it, build when a build waits for them to check it; left out when nothing waits. The person answers on the Waiting for Ben page: Approve takes it off, and Ask for changes takes it off and adds a line dated that day to notes, "Changes asked for: " and what to change. A task can also have layoutId, the id of a task layout it uses in place of its list's; left out to use the list's. Leave out any of these a task does not have.</p>

      <h2>Custom fields</h2>
      <p>The person's own fields are in fields in the backup file, left out when there are none. Each has id, updatedAt, name, type (text, number, date, choice for a drop-down, check for a check box, or link for a web address, http or https, or a claude:// link that opens the Claude app, or attachment for files kept in a folder for each task), options (a drop-down's options) and rank (its place, lower comes first). A task's values are in its custom, an object from a field's id to its value: text, a number, a date as YYYY-MM-DD, one of the options, true for a ticked box, or for an attachment field the task's folder: its Google Drive link, or its path in the folder the person chose. The files themselves are not in the backup: they are in that folder, inside Planner attachments (test-Planner attachments in the test version), named with the task's title, cleaned and cut to 60 characters, and its id in brackets; a path starts with the chosen folder's name. Planner sets this value itself when files are attached, so never write it. Leave a value out when there is none. A field with deleted true is hidden, and its values stay. A task layout shows the fields in its fields, in that order, after the title; a custom field is custom: followed by its id.</p>

      <h2>Saved searches</h2>
      <p>Saved advanced searches are in searches in the backup file, left out when there are none. Each has id, updatedAt, name, done (open, done or all) and groups: a list of groups, each a list of conditions; a task matches when it matches every condition of any group. It may have show (list or grid) and layoutId (the layout whose fields the grid shows). A condition has id and field (title, notes, doneWhen, steps, list, area, focus, priority, due, completed, important, or custom: followed by a field's id), then one of: text (contains), from and to (between, as YYYY-MM-DD days or numbers; either may be blank), values (any of: list, area or plan ids; high, medium, low or blank for priority; or a drop-down's options) or yes (true or false).</p>

      <h2>List order and Focus plan lists</h2>
      <p>A list can have rank too, a number that sets its place in the menu (lower comes first; lists without one come after). The person can also drag lists into order in the menu, which sets the same rank. A list can have sort too: due, importance, title, added, priority, focus, or custom: followed by a custom field's id (text, number, date, drop-down or check box), or null for the person's own order; sortReverse true runs it the other way, with tasks that have no value still last. A list can have colour too: blue, green, amber, red, purple, teal or pink, or null for none; it tints the list's page and its icon in the menu. A list can have show too: grid shows its open tasks as a table with a column for each field of its layout; left out for the usual list. While it has one, the list page shows its tasks in that order and ignores their rank, so set sort to null before putting tasks in order by rank. A Focus plan can have listId, the id of the list it is the plan for; the Focus page shows that list's name. Which tasks are in a plan is still set by each task's focusId.</p>

      <h2>Your own fields and changes to the file</h2>
      <p>Fields Planner does not know are kept as they are when it saves, so you can add your own. When the saved file changes, Planner shows the change within a minute, or as soon as the person comes back to the page; no reload is needed. To see it at once, press Refresh at the top of the page: it says Updated, Up to date or Could not read the file. If the person pressed Let Claude edit in Settings, work in your own copy instead: the file planner-claude.json beside theirs (in Google Drive it is named with their address, ending -planner-claude.json). Read their file but never write it. Save the whole data, with your changes, to your copy, rewriting that file in place rather than deleting or replacing it, because Planner can only read a file it made. Planner merges your copy in, the most recent change winning.</p>

      <h2>Claude's tool and skill</h2>
      <p>Claude can change Planner for the person through its own copy, with Planner's own code. This tool and skill match this version of Planner. Settings, task layouts and saved searches stay the person's own: Claude proposes a change to one with the propose call, and the person accepts or dismisses it in Settings, under Proposed changes.</p>
      <ul>
        <li><a href={appUrl + 'claude/planner-edit.mjs'} download>Download the tool (planner-edit.mjs)</a></li>
        <li><a href={appUrl + 'claude/SKILL.md'} download>Download the skill (SKILL.md)</a></li>
        <li><a href={appUrl + 'claude/workflow/SKILL.md'} download>Download the way of working with Claude (workflow/SKILL.md, the planner-workflow skill)</a></li>
      </ul>
      <ol>
        <li>In Planner's Settings, press Let Claude edit.</li>
        <li>Saving to a folder: give Claude that folder.</li>
        <li>Saving to Google Drive: install Google Drive for desktop, so Claude can rewrite its copy in place, and connect Claude's Google Drive connector, so it reads the latest version of the person's file.</li>
        <li>Put the skill in Claude's skills folder (for Claude Code, ~/.claude/skills/planner-edit/SKILL.md), and the tool where Claude can run it with Node 22 or later.</li>
      </ol>

      <h2>File formats</h2>
      <p>Each app's backup and import file follows a published JSON Schema. Write files to it and the app restores them:</p>
      <ul>
        <li><a href={appUrl + 'schemas/planner.schema.json'} target="_blank" rel="noreferrer">Planner</a></li>
        <li><a href={appUrl + 'schemas/trip.schema.json'} target="_blank" rel="noreferrer">Trip planner</a></li>
        <li><a href={appUrl + 'schemas/menu.schema.json'} target="_blank" rel="noreferrer">Menu planner</a></li>
        <li><a href={appUrl + 'schemas/exercise.schema.json'} target="_blank" rel="noreferrer">Exercise planner</a></li>
      </ul>
    </section>
  )
}
```
