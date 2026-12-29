# planner query.ts

**File:** `src/planner/query.ts`
**Tests:** `tests/planner-query.test.ts`, `tests/planner-attachmentField.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/customFields.ts`, `src/planner/layouts.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/transfer.ts`, `src/shared/records.ts`, `src/planner/waiting.ts`

## Purpose
Advanced search: the fields a condition can test, what is wrong with a condition, which tasks a search finds, saved searches, and the grid's columns and cells.

## Rules
- **fields**: Planner's own fields, then each live custom field, each with its kind and, for a drop-down, its options.
- **match**: a task matches when it matches every condition of any group; Done applies to the whole search; a condition with a problem matches nothing.
- **saved**: each saved search is a record with its own change time; a name must be unique.
- **attachment**: an attachment field is searched as text, like a link.
- **code-cell** ("Planner: link a task's spec cards and branch"): a grid cell for `code` is the branch then the spec card names, the ones there, joined with `, `.
- **grid-columns** ("In grid view the fields displayed should match the chosen layout"): `gridColumns(data, layoutId)` gives one column for each field of the layout, in its order, Steps included; with no layout or one that is gone, every built-in field then every live custom field. With the extras off the planning fields are left out, as Task details leaves them out. A Steps cell is "<done> of <all>", blank when there are none.
- **waiting** ("Show what Claude is waiting for me to review and approve"): `searchFields` has `waiting`, "Waiting for you", a choice of Plan to approve (`plan`), Build to check (`build`) and Nothing (`''`), after Starred; a task's value is `[task.waiting ?? '']`. Its grid cell is `waitingText(task)`.
- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the `waiting` search field is labelled "Waiting for you".
- **words** ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): `searchFields` has `{ key: 'words', label: 'Title or notes', kind: 'text' }` straight after `notes` and before `doneWhen`, so Title stays the first field and "Add condition" still starts with Title. A task's value for `words` is `task.title + '\n' + task.notes`, so a `words` condition matches when the title or the notes contain its text, ignoring case and the spaces around it, as the search box does. Example: with `text: ' INVOICE '`, a task titled `Pay the invoice` and one with notes `Invoice from Bunnings` both match. It is not a grid column: `gridColumns` and `cellText` do not change.

## Out of scope
Which conditions a search starts with when opened from the search box or a list: `searchStart.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    { key: 'notes', label: 'Notes', kind: 'text' },
    { key: 'doneWhen', label: 'Done when', kind: 'text' },
=======
    { key: 'notes', label: 'Notes', kind: 'text' },
    { key: 'words', label: 'Title or notes', kind: 'text' },
    { key: 'doneWhen', label: 'Done when', kind: 'text' },
>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'title': return task.title
    case 'notes': return task.notes
    case 'doneWhen': return task.doneWhen ?? ''
    case 'steps': return task.steps.map((s) => s.title).join('\n')
=======
    case 'title': return task.title
    case 'notes': return task.notes
    case 'words': return task.title + '\n' + task.notes
    case 'doneWhen': return task.doneWhen ?? ''
    case 'steps': return task.steps.map((s) => s.title).join('\n')
>>>>>>> REPLACE
```
