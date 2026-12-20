# planner bulkReadOne.ts

**File:** `src/planner/bulkReadOne.ts`
**Tests:** `tests/planner-bulkReadOne.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/planner/views.ts`, `src/shared/dates.ts`, `src/shared/records.ts`

## Purpose
Reads one entry of Gemini's answer as a bulk change, or gives null.

## Interface
```ts
export function readBulkAction(obj: Record<string, unknown>, data: PlannerData): BulkAction | null
```

## Rules
- **parse-keep**: it keeps, in order, only the entries that are a valid change, rebuilt with only the keys of their kind (others dropped), and at most `MAX_BULK` of them. A list id must be a live list's; a task id a live task's whose list is live; text must be a non-blank string, trimmed; a `due` must pass `isValidDate`. Per kind: `addTask` needs `list` and `title`, and keeps `due` only when valid; `editTask` needs `task` and at least one of `title` (text), `due` (a valid date, or null to clear it) and `important` (a boolean); `moveTask` needs `task` and a `list` that is not the task's own; `deleteTask` needs `task`; `addList` and `renameList` need `name` (and `renameList` its `list`); `deleteList` needs `list`; `mergeLists` needs `from` and `into`, different; `mergeTasks` needs `into` and `tasks`, an array of task ids, each different from `into` and without repeats, at least one; `orderLists` needs `lists` naming every live list exactly once. Anything else is dropped without a message.
- **one**: this file reads one entry; reading the list and keeping to `MAX_BULK` are in `bulkParse.ts`.

## Out of scope
Reading the answer's JSON.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'
import type { BulkAction } from './bulkTypes.ts'
import { liveLists } from './views.ts'
import { isValidDate } from '../shared/dates.ts'
import { live } from '../shared/records.ts'

function makeValidators(data: PlannerData) {
  const listIds = new Set(liveLists(data).map((l) => l.id))
  const isList = (id: unknown): id is string => typeof id === 'string' && listIds.has(id)
  const isTask = (id: unknown): id is string =>
    typeof id === 'string' && live(data.tasks).some((t) => t.id === id && listIds.has(t.listId))
  const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null)
  return { isList, isTask, text }
}

/** One entry of Gemini's answer as a change, rebuilt with only its own fields; null when it is not a valid change to this data. */
export function readBulkAction(obj: Record<string, unknown>, data: PlannerData): BulkAction | null {
  const { isList, isTask, text: textFunc } = makeValidators(data)
  let action: BulkAction | null = null
  switch (obj.kind) {
    case 'addTask': {
      const list = typeof obj.list === 'string' ? obj.list : ''
      const title = textFunc(obj.title)
      if (list && title && isList(list)) {
        const due = typeof obj.due === 'string' && isValidDate(obj.due) ? obj.due : undefined
        action = { kind: 'addTask', list, title, ...(due !== undefined ? { due } : {}) }
      }
      break
    }

    case 'editTask': {
      const task = typeof obj.task === 'string' ? obj.task : ''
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

        // At least one change required
        if (Object.keys(changes).length > 0) {
          action = { kind: 'editTask', task, ...changes }
        }
      }
      break
    }

    case 'moveTask': {
      const task = typeof obj.task === 'string' ? obj.task : ''
      const list = typeof obj.list === 'string' ? obj.list : ''
      if (task && list && isTask(task) && isList(list)) {
        const taskObj = live(data.tasks).find((t) => t.id === task)
        if (taskObj && taskObj.listId !== list) {
          action = { kind: 'moveTask', task, list }
        }
      }
      break
    }

    case 'deleteTask': {
      const task = typeof obj.task === 'string' ? obj.task : ''
      if (task && isTask(task)) {
        action = { kind: 'deleteTask', task }
      }
      break
    }

    case 'addList': {
      const name = textFunc(obj.name)
      if (name) {
        action = { kind: 'addList', name }
      }
      break
    }

    case 'renameList': {
      const list = typeof obj.list === 'string' ? obj.list : ''
      const name = textFunc(obj.name)
      if (list && name && isList(list)) {
        action = { kind: 'renameList', list, name }
      }
      break
    }

    case 'deleteList': {
      const list = typeof obj.list === 'string' ? obj.list : ''
      if (list && isList(list)) {
        action = { kind: 'deleteList', list }
      }
      break
    }

    case 'mergeLists': {
      const from = typeof obj.from === 'string' ? obj.from : ''
      const into = typeof obj.into === 'string' ? obj.into : ''
      if (from && into && from !== into && isList(from) && isList(into)) {
        action = { kind: 'mergeLists', from, into }
      }
      break
    }

    case 'mergeTasks': {
      const tasks = Array.isArray(obj.tasks) ? obj.tasks.filter((t: unknown) => typeof t === 'string') : []
      const into = typeof obj.into === 'string' ? obj.into : ''
      if (into && tasks.length > 0 && tasks.every((t) => isTask(t)) && !tasks.includes(into) && new Set(tasks).size === tasks.length) {
        action = { kind: 'mergeTasks', tasks, into }
      }
      break
    }

    case 'orderLists': {
      const lists = Array.isArray(obj.lists) ? obj.lists.filter((l: unknown) => typeof l === 'string') : []
      // Check that all lists are live and that we have exactly the right number of them
      if (lists.length > 0 && lists.every((l) => isList(l)) && new Set(lists).size === lists.length && lists.length === liveLists(data).length) {
        action = { kind: 'orderLists', lists }
      }
      break
    }
  }
  return action
}
```
