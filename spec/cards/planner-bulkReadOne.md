# planner bulkReadOne.ts

**File:** `src/planner/bulkReadOne.ts`
**Tests:** `tests/planner-bulkReadOne.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/views.ts`, `src/shared/dates.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`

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

## Out of scope
Reading the answer's JSON.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { DateString, PlannerData } from './types.ts'
=======
import type { PlannerData } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { liveLists } from './views.ts'
import { isValidDate } from '../shared/dates.ts'
=======
import { liveLists } from './views.ts'
import { readTaskFields } from './bulkTaskFields.ts'
import { isValidDate } from '../shared/dates.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
      if (task && isTask(task)) {
        const changes: Partial<{ title: string; due: DateString | null; important: boolean }> = {}
        if (typeof obj.title === 'string') {
          const trimmed = obj.title.trim()
          if (trimmed) changes.title = trimmed
        }
        if (obj.due === null || (typeof obj.due === 'string' && isValidDate(obj.due))) {
          changes.due = obj.due as DateString | null
        }
        if (typeof obj.important === 'boolean') {
          changes.important = obj.important
        }
=======
      const found = isTask(task) ? live(data.tasks).find((t) => t.id === task) : undefined
      const fields = found ? readTaskFields(obj, data, found) : null
      if (fields) action = { kind: 'editTask', task, ...fields }
      break
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
        // At least one change required
        if (Object.keys(changes).length > 0) {
          action = { kind: 'editTask', task, ...changes }
        }
      }
=======
    case 'setListArea': {
      const list = typeof obj.list === 'string' ? obj.list : ''
      const area = obj.area === null || (typeof obj.area === 'string' && live(data.areas).some((a) => a.id === obj.area)) ? obj.area : undefined
      const was = data.lists.find((l) => l.id === list)
      if (isList(list) && area !== undefined && was && was.areaId !== area) action = { kind: 'setListArea', list, area }
>>>>>>> REPLACE
```
