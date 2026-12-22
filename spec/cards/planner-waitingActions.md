# planner waitingActions.ts

**File:** `src/planner/waitingActions.ts`
**Tests:** `tests/planner-waitingActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/waiting.ts`

## Purpose
The actions of the Waiting for Ben page ("Show what Claude is waiting for me to review and approve").

## Rules
- **waiting**: `approve(taskId)` runs `approve(data, taskId, now)`, and `askForChanges(taskId, what)` runs `askForChanges(data, taskId, what, now)`; each says whether the change was made.

## Out of scope
Setting what a task waits for, which `save` does.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import { approve, askForChanges } from './waiting.ts'

export interface WaitingActions {
  /** Approves the plan or build the task waits for, so nothing is waiting any more. */
  approve(taskId: string): boolean
  /** Sends the task back with a dated note line saying what to change; nothing is waiting any more. */
  askForChanges(taskId: string, what: string): boolean
}

/** The actions of the Waiting for Ben page. Each runs one change and says whether it was made. */
export function waitingActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WaitingActions {
  return {
    approve(taskId) {
      return run((data, now) => approve(data, taskId, now))
    },
    askForChanges(taskId, what) {
      return run((data, now) => askForChanges(data, taskId, what, now))
    },
  }
}
```
