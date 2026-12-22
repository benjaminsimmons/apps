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
- **grid-columns** ("In grid view the fields displayed should match the chosen layout"): `gridColumns(data, layoutId)` gives one column for each field of the layout, in its order, Steps included; with no layout or one that is gone, every built-in field then every live custom field. With the extras off the planning fields are left out, as Task details leaves them out. A Steps cell is "<done> of <all>", blank when there are none.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
/** The grid's columns after Title: the fields of the layout chosen, or of every field, without Steps and, with the extras off, without the planning fields. */
=======
/** The grid's columns after Title: one for each field of the layout chosen, in its order, or for every field; with the extras off, without the planning fields. */
>>>>>>> REPLACE
<<<<<<< SEARCH
  return shownFields(layout, fields).filter((f) => f !== 'steps').flatMap((f) => all.filter((a) => a.field === f))
=======
  return shownFields(layout, fields).flatMap((f) => all.filter((a) => a.field === f))
>>>>>>> REPLACE
```
