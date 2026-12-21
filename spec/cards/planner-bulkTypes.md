# planner bulkTypes.ts

**File:** `src/planner/bulkTypes.ts`
**Tests:** `tests/planner-bulkTypes.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTaskFields.ts`

## Purpose
The bulk changes Gemini may suggest, what is kept to undo one, the limit, and the message for an answer that cannot be read.

## Interface
```ts
export type BulkAction =
  | { kind: 'addTask'; list: string; title: string; due?: DateString }
  | { kind: 'editTask'; task: string; title?: string; due?: DateString | null; important?: boolean }
  | { kind: 'moveTask'; task: string; list: string }
  | { kind: 'deleteTask'; task: string }
  | { kind: 'addList'; name: string }
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'deleteList'; list: string }
  | { kind: 'mergeLists'; from: string; into: string }
  | { kind: 'mergeTasks'; tasks: string[]; into: string }
  | { kind: 'orderLists'; lists: string[] }
export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."
```

## Rules
- **all-fields**: `editTask` is `{ kind: 'editTask'; task: string } & BulkTaskFields` (from `bulkTaskFields.ts`), so a change can set any task field ("Allow Gemini to get and suggest changes for all task fields"); `setListArea` `{ kind: 'setListArea'; list: string; area: string | null }` puts a list in an area or takes it out, and comes straight before `deleteList` in the union.
- **ids**: a change names lists and tasks by id, never by name.

## Out of scope
Making the changes.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { DateString, PlannerData } from './types.ts'

=======
import type { DateString, PlannerData } from './types.ts'
import type { BulkTaskFields } from './bulkTaskFields.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  | { kind: 'editTask'; task: string; title?: string; due?: DateString | null; important?: boolean }
=======
  | ({ kind: 'editTask'; task: string } & BulkTaskFields)
>>>>>>> REPLACE
<<<<<<< SEARCH
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'deleteList'; list: string }
=======
  | { kind: 'renameList'; list: string; name: string }
  | { kind: 'setListArea'; list: string; area: string | null }
  | { kind: 'deleteList'; list: string }
>>>>>>> REPLACE
```
