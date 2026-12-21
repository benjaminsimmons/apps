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

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      key: customKey(f.id), label: f.name, kind: f.type === 'link' ? 'text' : f.type,
=======
      key: customKey(f.id), label: f.name, kind: f.type === 'link' || f.type === 'attachment' ? 'text' : f.type,
>>>>>>> REPLACE
```
