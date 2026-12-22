# planner bulkReadOne.ts

**File:** `src/planner/bulkReadOne.ts`
**Tests:** `tests/planner-bulkReadOne.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/views.ts`, `src/shared/dates.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`, `src/planner/proposals.ts`, `src/planner/proposalShape.ts`

## Purpose
Reads one entry of Gemini's answer as a bulk change, or gives null.

## Interface
```ts
export function readBulkAction(obj: Record<string, unknown>, data: PlannerData): BulkAction | null
```

## Rules
- **parse-keep**: it keeps, in order, only the entries that are a valid change, rebuilt with only the keys of their kind (others dropped), and at most `MAX_BULK` of them. A list id must be a live list's; a task id a live task's whose list is live; text must be a non-blank string, trimmed; a `due` must pass `isValidDate`. Per kind: `addTask` needs `list` and `title`, and keeps `due` only when valid; `editTask` needs `task` and at least one of `title` (text), `due` (a valid date, or null to clear it) and `important` (a boolean); `moveTask` needs `task` and a `list` that is not the task's own; `deleteTask` needs `task`; `addList` and `renameList` need `name` (and `renameList` its `list`); `deleteList` needs `list`; `mergeLists` needs `from` and `into`, different; `mergeTasks` needs `into` and `tasks`, an array of task ids, each different from `into` and without repeats, at least one; `orderLists` needs `lists` naming every live list exactly once. Anything else is dropped without a message.
- **edit-task**: an `editTask` naming a live task in a live list is `{ kind: 'editTask', task, ...readTaskFields(obj, data, thatTask) }`; null when `readTaskFields` gives null.
- **list-area**: a `setListArea` needs a live list and `area` either null or a live area's id, different from the list's `areaId`; otherwise null.
- **one**: this file reads one entry; reading the list and keeping to `MAX_BULK` are in `bulkParse.ts`.
- **propose** ("Allow Gemini to alter settings"): `{kind:'propose'}` is read when `isChange(obj.change)` and `addProposal` on the data accepts it (any throw gives null), as `{ kind: 'propose', change: cleanChange(obj.change), why }` with `why` the trimmed text or `''`.

## Out of scope
Reading the answer's JSON.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { live } from '../shared/records.ts'

=======
import { live } from '../shared/records.ts'
import { addProposal } from './proposals.ts'
import { cleanChange, isChange } from './proposalShape.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
    }
  }
=======
    }

    case 'propose': {
      // Checked by proposing it, so one that could never be accepted is left out now.
      if (!isChange(obj.change)) break
      const why = typeof obj.why === 'string' ? obj.why.trim() : ''
      try {
        addProposal(data, obj.change, why, 'check', new Date())
        action = { kind: 'propose', change: cleanChange(obj.change), why }
      } catch {
        action = null
      }
      break
    }
  }
>>>>>>> REPLACE
```
