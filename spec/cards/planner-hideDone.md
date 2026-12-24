# planner hideDone.ts

**File:** `src/planner/hideDone.ts`
**Tests:** `tests/planner-hideDone.test.ts`
**Depends on:** `src/planner/types.ts`

## Purpose
Where completed tasks are hidden on this device (each list's page, and the search page), as kept in this browser, and which tasks are left to show.

## Interface
```ts
import type { Task } from './types.ts'

/** The browser storage item that keeps the places whose completed tasks are hidden. */
export const HIDE_DONE_ITEM = 'planner-hide-done'

/** The place name of the search page. */
export const SEARCH_PLACE = 'search'

/** The place name of one list's page. */
export function listPlace(listId: string): string

/** The places kept in this browser; anything unreadable hides nothing. */
export function readHideDone(text: string | null): string[]

/** The places after hiding or showing one place's completed tasks; the array given is not changed. */
export function setHideDone(places: string[], place: string, hide: boolean): string[]

/** The tasks to show: only those still to do while `hide` is true, otherwise every task, in the order given. */
export function withoutDone(tasks: Task[], hide: boolean): Task[]
```

## Rules
- **places** ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"): `listPlace('shop')` gives `'list:shop'`, so a list's place can never be the search page's `'search'`. `HIDE_DONE_ITEM` is `'planner-hide-done'`.
- **read**: `readHideDone(text)` reads a JSON array and keeps its strings, each once, in order. `readHideDone('["list:a","search","list:a",3]')` gives `['list:a', 'search']`. `null`, text that is not JSON, and JSON that is not an array (`'{"a":true}'`) all give `[]`.
- **set**: `setHideDone(places, place, true)` adds `place` at the end when it is not there yet, and leaves the places as they are when it is. `setHideDone(places, place, false)` takes it out. `setHideDone(['search'], 'list:a', true)` gives `['search', 'list:a']`, and `setHideDone(['search', 'list:a'], 'search', false)` gives `['list:a']`. The array given is never changed.
- **without**: `withoutDone(tasks, true)` gives the tasks whose `done` is false, in the order given. `withoutDone(tasks, false)` gives every task, in the order given.

## Out of scope
Reading or writing the browser storage itself, and the switch on the page: `HideDoneSwitch.tsx` does both.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** Where completed tasks are hidden on this device, and which tasks are left to show
 * ("Lists filters and search should  should optionally hide completed or not include them including in count totals displayed"). */
import type { Task } from './types.ts'

/** The browser storage item that keeps the places whose completed tasks are hidden. */
export const HIDE_DONE_ITEM = 'planner-hide-done'

/** The place name of the search page. */
export const SEARCH_PLACE = 'search'

/** The place name of one list's page. */
export function listPlace(listId: string): string {
  return `list:${listId}`
}

/** The places kept in this browser; anything unreadable hides nothing. */
export function readHideDone(text: string | null): string[] {
  if (text === null) return []
  let value: unknown
  try { value = JSON.parse(text) } catch { return [] }
  if (!Array.isArray(value)) return []
  const places: string[] = []
  for (const item of value) if (typeof item === 'string' && !places.includes(item)) places.push(item)
  return places
}

/** The places after hiding or showing one place's completed tasks; the array given is not changed. */
export function setHideDone(places: string[], place: string, hide: boolean): string[] {
  if (hide) return places.includes(place) ? [...places] : [...places, place]
  return places.filter((p) => p !== place)
}

/** The tasks to show: only those still to do while `hide` is true, otherwise every task, in the order given. */
export function withoutDone(tasks: Task[], hide: boolean): Task[] {
  return hide ? tasks.filter((t) => !t.done) : [...tasks]
}
```
