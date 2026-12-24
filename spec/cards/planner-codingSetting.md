# planner codingSetting.ts

**File:** `src/planner/codingSetting.ts`
**Tests:** `tests/planner-codingSetting.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
The Coding with AI switch in Settings: off unless the person turns it on, or the file already has a work order ("Planner: a setting that turns on coding with AI"). While it is off, Planner hides the Agents page, work orders, Work to approve, Let Qwen edit and Let Gemini edit, Start work and the Gemini branch review.

## Interface
```ts
import type { PlannerData } from './types.ts'
export function codingOn(data: PlannerData): boolean
export function setCoding(data: PlannerData, on: boolean, now: Date): PlannerData
```

## Rules
- **on**: `codingOn` is true when `settings.codingWithAi` is true, or when it is left out and a task that is not deleted has a `work` order; false otherwise, so a new file has it off and a switched-off file stays off.
- **set**: `setCoding` saves `codingWithAi` as `on`, with `settings.changed.codingWithAi` set to the ISO time of `now`, or one millisecond after its last change time when `now` is not later, so the newest change always wins a merge. The rest of the data is kept.
- **dev-areas**: `isDevTask(data, task)` is true when no development areas are chosen (`settings.devAreas` left out) or the task's list is in one of them; `setDevAreas(data, ids, now)` saves the choice with its own change time `changed.devAreas`, always later than the last ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner").

## Out of scope
Merging the switch (`viewSettings.ts` merges every `changed` key) and keeping it out of an agent's copy (`agentCopies.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import type { PlannerData } from './types.ts'
=======
import type { PlannerData, Task } from './types.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  return on === true || (on === undefined && data.tasks.some((t) => t.work !== undefined && t.deleted !== true))
}
=======
  return on === true || (on === undefined && data.tasks.some((t) => t.work !== undefined && t.deleted !== true))
}

/** True when the task is development work: no development areas chosen yet, or its list is in one of them
 * ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
export function isDevTask(data: PlannerData, task: Task): boolean {
  const chosen = data.settings.devAreas
  if (chosen === undefined) return true
  const area = data.lists.find((l) => l.id === task.listId)?.areaId ?? null
  return area !== null && chosen.includes(area)
}

/** Chooses the development areas, with the choice's own change time, always later than its last one. */
export function setDevAreas(data: PlannerData, areaIds: string[], now: Date): PlannerData {
  const was = Date.parse(data.settings.changed?.devAreas ?? '') || 0
  const at = new Date(Math.max(now.getTime(), was + 1)).toISOString()
  return { ...data, settings: { ...data.settings, devAreas: [...new Set(areaIds)], changed: { ...data.settings.changed, devAreas: at } } }
}
>>>>>>> REPLACE
```
