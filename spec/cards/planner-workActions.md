# planner workActions.ts

**File:** `src/planner/workActions.ts`
**Tests:** `tests/planner-workActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/workTypes.ts`, `src/planner/rounds.ts`, `src/planner/workWaiting.ts`

## Purpose
The work-order actions, which Planner's screens and Claude's edit tool call ("Planner: documents in rounds, each approval tied to the exact text").

## Interface
```ts
import type { Change } from './usePlanner.ts'
import type { AgentName, Decision, DocumentType, LineComment } from './workTypes.ts'
export interface WorkActions {
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
  decide(taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]): boolean
}
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions
```

## Rules
- **submit**: `submitDocument(taskId, type, body, by)` runs `addRound(data, taskId, type, body, by, now)` and says whether the change was made.

- **decide** ("Planner: approve or send back from Waiting for Ben"): `decide(taskId, type, answer, comments)` runs `decide(data, taskId, type, answer, comments, now)` from `./workWaiting.ts` and says whether the change was made.
## Out of scope
Ben's decisions.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { AgentName, DocumentType } from './workTypes.ts'
import { addRound } from './rounds.ts'

=======
import type { AgentName, Decision, DocumentType, LineComment } from './workTypes.ts'
import { addRound } from './rounds.ts'
import { decide } from './workWaiting.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
}
=======
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
  /** Records Ben's answer on the latest round of the task's document; Send back needs a comment ("Planner: approve or send back from Waiting for Ben"). */
  decide(taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]): boolean
}
>>>>>>> REPLACE
<<<<<<< SEARCH
    },
  }
=======
    },
    decide(taskId, type, answer, comments) {
      return run((data, now) => decide(data, taskId, type, answer, comments, now))
    },
  }
>>>>>>> REPLACE
```
