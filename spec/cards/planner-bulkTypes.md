# planner bulkTypes.ts

**File:** `src/planner/bulkTypes.ts`
**Tests:** `tests/planner-bulkTypes.test.ts`
**Depends on:** `src/planner/types.ts`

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
- **ids**: a change names lists and tasks by id, never by name.

## Out of scope
Making the changes.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'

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

/** What one bulk change did, so it can be undone: the data just before it and just after it. */
export interface BulkUndo { before: PlannerData; after: PlannerData }

export const MAX_BULK = 50
export const BULK_UNREADABLE = "Gemini's answer could not be read. Try asking again, in other words."
```
