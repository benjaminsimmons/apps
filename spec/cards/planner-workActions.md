# planner workActions.ts

**File:** `src/planner/workActions.ts`
**Tests:** `tests/planner-workActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/workTypes.ts`, `src/planner/rounds.ts`

## Purpose
The work-order actions, which Planner's screens and Claude's edit tool call ("Planner: documents in rounds, each approval tied to the exact text").

## Interface
```ts
import type { Change } from './usePlanner.ts'
import type { AgentName, DocumentType } from './workTypes.ts'
export interface WorkActions { submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean }
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions
```

## Rules
- **submit**: `submitDocument(taskId, type, body, by)` runs `addRound(data, taskId, type, body, by, now)` and says whether the change was made.

## Out of scope
Ben's decisions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import type { AgentName, DocumentType } from './workTypes.ts'
import { addRound } from './rounds.ts'

export interface WorkActions {
  /** Adds a document to the task as its next round ("Planner: documents in rounds, each approval tied to the exact text"). */
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
}

/** The work-order actions. Each runs one change and says whether it was made. */
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions {
  return {
    submitDocument(taskId, type, body, by) {
      return run((data, now) => addRound(data, taskId, type, body, by, now))
    },
  }
}
```
