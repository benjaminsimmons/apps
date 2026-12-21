# planner query.ts

**File:** `src/planner/query.ts`
**Tests:** `tests/planner-query.test.ts`, `tests/planner-attachmentField.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/customFields.ts`, `src/planner/layouts.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/transfer.ts`, `src/shared/records.ts`

## Purpose
Advanced search: the fields a condition can test, what is wrong with a condition, which tasks a search finds, saved searches, and the grid's columns and cells.

## Rules
- **fields**: Planner's own fields, then each live custom field, each with its kind and, for a drop-down, its options.
- **match**: a task matches when it matches every condition of any group; Done applies to the whole search; a condition with a problem matches nothing.
- **saved**: each saved search is a record with its own change time; a name must be unique.
- **attachment**: an attachment field is searched as text, like a link.
- **code-cell** ("Planner: link a task's spec cards and branch"): a grid cell for `code` is the branch then the spec card names, the ones there, joined with `, `.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    case 'tokens': return task.tokenEstimate === undefined ? '' : String(task.tokenEstimate)
    case 'steps': return task.steps.length === 0 ? '' : task.steps.filter((s) => s.done).length + ' of ' + task.steps.length
=======
    case 'tokens': return task.tokenEstimate === undefined ? '' : String(task.tokenEstimate)
    case 'code': return [task.branch ?? '', ...(task.specCards ?? '').split('\n')].filter((t) => t !== '').join(', ')
    case 'steps': return task.steps.length === 0 ? '' : task.steps.filter((s) => s.done).length + ' of ' + task.steps.length
>>>>>>> REPLACE
```
