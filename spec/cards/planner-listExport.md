# planner listExport.ts

**File:** `src/planner/listExport.ts`
**Tests:** `tests/planner-listExport.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/records.ts`

## Purpose
One list as a file to send by email ("Export a list to json to email its details"): a Planner backup that holds just that list, and its file name.

## Rules
- **file-name**: `listFileName(name, today)` is `planner-list-<slug>-<today>.json`, the slug being the name in lower case with each run of characters other than a-z and 0-9 made one hyphen, and no hyphen at either end; `list` when nothing is left.
- **contents**: `listExport(data, listId)` gives `version: 1`, `lists` holding only the live list, `tasks` every live task in it (done ones too, as they are, so notes, steps and field values come with them), `areas` the list's area if it is live, `plans` the live plans its tasks' `focusId` name, `fields` the live custom fields (left out when there are none), and `settings: { extras: false }`, so restoring it changes none of the other person's settings. A missing or deleted list gives null.

## Out of scope
Exporting several lists, or a format other than JSON.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { DateString, PlannerData } from './types.ts'
import { live } from '../shared/records.ts'

/** The file name for a list's export: `planner-list-`, the name in lower case with hyphens between its words, and the day. */
export function listFileName(name: string, today: DateString): string {
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
  return `planner-list-${slug === '' ? 'list' : slug}-${today}.json`
}

/**
 * A Planner backup holding one live list: the list, every live task in it (done ones too) with its notes, steps and
 * field values, the area and focus plans they use, and the custom fields. Restoring it on another device adds the list.
 * A list that is missing or deleted gives null.
 */
export function listExport(data: PlannerData, listId: string): PlannerData | null {
  const list = live(data.lists).find((l) => l.id === listId)
  if (list === undefined) return null
  const tasks = live(data.tasks).filter((t) => t.listId === listId)
  const planIds = new Set(tasks.map((t) => t.focusId))
  const fields = live(data.fields ?? [])
  return {
    version: 1,
    lists: [list],
    tasks,
    areas: live(data.areas).filter((a) => a.id === list.areaId),
    plans: live(data.plans).filter((p) => planIds.has(p.id)),
    ...(fields.length > 0 && { fields }),
    // Plain settings, so restoring the file elsewhere changes none of that person's settings.
    settings: { extras: false },
  }
}
```
