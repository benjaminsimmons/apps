# planner PasteImport.tsx

**File:** `src/planner/PasteImport.tsx`
**Tests:** `tests/planner-PasteImport.test.tsx`
**Depends on:** `src/planner/paste.ts`

## Purpose
The "Paste to import" box: paste tasks copied from anywhere (an email, a spreadsheet, another app, or an AI assistant),
check the preview, then import them.

## Interface
```ts
import type { JSX } from 'react'
import type { PasteRow } from './paste.ts'

export function PasteImport(props: { defaultList: string; onImport: (rows: PasteRow[]) => boolean }): JSX.Element
```

## Rules
- **section**: a `<section aria-labelledby="paste-title">` with `<h2 id="paste-title">` reading `Paste to import`, then a `<p>` reading `Paste one task per line, or rows copied from a spreadsheet with a header row: Title, List, Due, Notes, Important, Done, Steps.`, then a `<p>` reading `Put a task's steps in its Steps cell, separated by semicolons. Start a step with [x] to mark it done.`
- **box**: a visible `<label htmlFor="paste-box">` reading `Tasks to import` and a `<textarea id="paste-box" rows={8}>`.
- **preview**: while the text is not blank, the preview is `parsePaste(text, defaultList)`, worked out during render. When it has rows, a `<table>` follows with `<caption>` reading `'Preview: ' + n + ' tasks'` (or `'Preview: 1 task'`), a header row of `<th scope="col">` cells `Title`, `List`, `Due`, `Done`, and one row per task with its title, list, due date (or `''`) and `Yes` or `No`. When any row has steps ("Planner: a Steps column in the paste import"), a last `Steps` column shows each row's number of steps.
- **problems**: each problem is an `<li>` in a `<ul className="problems">`, shown only when there are problems.
- **import**: a `<button type="button">` reading `'Import ' + n + ' tasks'` (`'Import 1 task'` for one, `'Import 0 tasks'` and `disabled` when there are none). Clicking it calls `onImport(rows)`; when that returns true the text is cleared and a `<p role="status">` shows `'Imported ' + n + ' tasks.'` (or `'Imported 1 task.'`).

## Out of scope
Reading files, editing rows in the preview.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  const hasProblems = preview.problems.length > 0

=======
  const hasProblems = preview.problems.length > 0
  const hasSteps = preview.rows.some((row) => row.steps.length > 0)

>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>Paste one task per line, or rows copied from a spreadsheet with a header row: Title, List, Due, Notes, Important, Done.</p>
=======
      <p>Paste one task per line, or rows copied from a spreadsheet with a header row: Title, List, Due, Notes, Important, Done, Steps.</p>
      <p>Put a task's steps in its Steps cell, separated by semicolons. Start a step with [x] to mark it done.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
                <th scope="col">Done</th>
              </tr>
=======
                <th scope="col">Done</th>
                {hasSteps && <th scope="col">Steps</th>}
              </tr>
>>>>>>> REPLACE
<<<<<<< SEARCH
                  <td>{row.done ? 'Yes' : 'No'}</td>
                </tr>
=======
                  <td>{row.done ? 'Yes' : 'No'}</td>
                  {hasSteps && <td>{row.steps.length}</td>}
                </tr>
>>>>>>> REPLACE
```
