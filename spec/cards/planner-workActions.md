# planner workActions.ts

**File:** `src/planner/workActions.ts`
**Tests:** `tests/planner-workActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/workTypes.ts`, `src/planner/rounds.ts`, `src/planner/workWaiting.ts`, `src/planner/workWrite.ts`, `src/planner/geminiReview.ts`, `src/planner/startWork.ts`

## Purpose
The work-order actions, which Planner's screens and Claude's edit tool call ("Planner: documents in rounds, each approval tied to the exact text").

## Interface
```ts
import type { Change } from './usePlanner.ts'
import type { AgentName, Decision, DocumentType, LineComment, WorkOrder } from './workTypes.ts'
export interface WorkActions {
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
  decide(taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]): boolean
  setWork(taskId: string, work: WorkOrder): boolean
  geminiReview(taskId: string, branch: string, findings: string): boolean
}
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions
```

## Rules
- **submit**: `submitDocument(taskId, type, body, by)` runs `addRound(data, taskId, type, body, by, now)` and says whether the change was made.

- **decide** ("Planner: approve or send back from Waiting for Ben"): `decide(taskId, type, answer, comments)` runs `decide(data, taskId, type, answer, comments, now)` from `./workWaiting.ts` and says whether the change was made.
- **set-work** ("Planner: merge a copy file per agent, not only Claude's"): `setWork(taskId, work)` runs `setWork(data, taskId, work, now)` from `./workWrite.ts` and says whether the change was made. Claude's edit tool sends it as `{ "call": "setWork", "args": [{ "task": "<exact title>" }, <WorkOrder>] }`.
- **gemini-review** ("Planner: Gemini reviews a task's branch diff"): `geminiReview(taskId, branch, findings)` runs `saveReview` from `./geminiReview.ts`.
- **start-work** ("Planner: start work on a task or a Focus plan from Planner"): `startWork(taskIds)` runs `startWork` from `./startWork.ts` and says whether it was made.
## Out of scope
Ben's decisions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { saveReview } from './geminiReview.ts'

=======
import { saveReview } from './geminiReview.ts'
import { startWork } from './startWork.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  geminiReview(taskId: string, branch: string, findings: string): boolean
}
=======
  geminiReview(taskId: string, branch: string, findings: string): boolean
  /** Writes a new work order on each task named that can start, with roles from the Agents page ("Planner: start work on a task or a Focus plan from Planner"). */
  startWork(taskIds: string[]): boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
    },
  }
=======
    },
    startWork(taskIds) {
      return run((data, now) => startWork(data, taskIds, now))
    },
  }
>>>>>>> REPLACE
```
