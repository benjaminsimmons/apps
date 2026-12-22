# planner usePlanner.ts

**File:** `src/planner/usePlanner.ts`
**Tests:** `tests/planner-usePlanner.test.ts`, `tests/planner-usePlanner-copyMerge.test.ts`
**Depends on:** `src/shared/storage.ts`, `src/shared/TopBar.tsx`, `src/shared/useSavedData.ts`, `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/persist.ts`, `src/planner/transfer.ts`, `src/planner/copyMerge.ts`

## Purpose
The React hook that holds the Planner's data: loads it from the chosen storage, applies each change, and saves it.
Every change goes through one function, `run`, so error messages and saving work the same everywhere.
It also remembers when Claude's copy was last merged in, for the line in Settings ("Planner: show the copy-merged line in Settings").

## Interface
```ts
import type { TextStore } from '../shared/storage.ts'
import type { SaveState } from '../shared/TopBar.tsx'
import type { DateString, PlannerData } from './types.ts'
import type { CopyMerge } from './copyMerge.ts'

export type Change = (data: PlannerData, now: Date) => PlannerData

export interface PlannerApi {
  data: PlannerData
  loaded: boolean
  today: DateString
  message: string
  saveState: SaveState
  run(change: Change, replaceUnreadable?: boolean): boolean
  clearMessage(): void
  /** Reads the file again now, after any save in progress, and says what happened. */
  refresh(): Promise<string>
  /** When Claude's copy was last merged in and how many records it brought; undefined until a read merges it in. */
  copyMerge: CopyMerge | undefined
}

/** How often the file is read again while the page is open: once a minute. */
export const REFRESH_MS = 60_000
export const LOAD_FAILED = 'Your saved tasks could not be read. Restore a backup from Import and export.'

export function systemClock(): Date
export function usePlanner(store: TextStore, clock?: () => Date): PlannerApi
```

## Rules
- **shared**: loading, saving in order, merging after a change of store, messages and unreadable files are all in `src/shared/useSavedData.ts`. This file gives it `SAVING`, made once outside the hook, with its `load` swapped for one that records the merge (see **copy-merge**); that swap is made once per hook (`useMemo` with no dependencies), so the file is not loaded again on each render. This file adds reading the file again.
- **today**: `today` is `todayString(clock())`.
- **default-clock**: `clock` defaults to `systemClock`, which returns `new Date()`. The default must be the module-level `systemClock` function itself (never a new arrow function on each render), so the effect does not run again on every render.
- **refresh**: changes another app or Claude writes to the file show without a reload (#326 (Planner: show changes made to the file without a reload)). After the first load, the file is read again
  when the window gets focus (`window` `focus`), when the page becomes visible (`document` `visibilitychange` with `visibilityState` `'visible'`),
  and every `REFRESH_MS` (`window.setInterval`). A read is skipped while any save is still running or the page is hidden. The file is read with `loadCounted(store, clock())`, and its `data` is merged with
  `mergeData(current(), stored)`; when that differs from the current data (compare `exportJson` of both) it becomes `data`. A refresh never saves,
  never changes `message` or `saveState`, and ignores a file that cannot be read. The listeners and the timer are removed when `store` changes or the page closes.
- **refresh-now**: `refresh()` waits for the saves asked for so far (`whenSaved()`) to finish, then reads the file with `loadCounted(store, clock())` and merges its `data` with `mergeData(current(), stored)`. When the merged data differs from the current data (compare `exportJson`), it becomes `data` and the promise resolves to `Updated`; otherwise it resolves to `Up to date`. When the file cannot be read it resolves to `Could not read the file` and nothing changes. It never saves and never changes `message` or `saveState` (#333 (Planner: a Refresh button that rereads the saved file now)).
- **copy-merge**: `copyMerge` is undefined until a read of the file merges Claude's copy in. Every read that finishes (the first load, a load after a change of store, each refresh and `refresh()`) and whose `claude` from `loadCounted` is not null sets it to `{ at: now.toISOString(), changes: claude }`, where `now` is the time that read gave `loadCounted`, whether or not the data changed. A read whose `claude` is null leaves it as it was. It is never saved and is not part of the data.

## Shape
One helper reads the file and records the merge; the load and both refreshes use it:
```ts
function counted(record: (merge: CopyMerge) => void) {
  return (store: TextStore, now: Date): Promise<PlannerData> => loadCounted(store, now).then((loaded) => {
    if (loaded.claude !== null) record({ at: now.toISOString(), changes: loaded.claude })
    return loaded.data
  })
}
```
In the hook: `const [copyMerge, setCopyMerge] = useState<CopyMerge | undefined>(undefined)`, then
`const saving = useMemo(() => ({ ...SAVING, load: counted(setCopyMerge) }), [])`, passed to `useSavedData` in place of `SAVING`;
the refreshes read with `counted(setCopyMerge)(store, clock())`.

## Out of scope
Undo, choosing the storage, debouncing saves, telling the person that the file changed, keeping `copyMerge` after the page closes.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { useCallback, useEffect } from 'react'
=======
import { useCallback, useEffect, useMemo, useState } from 'react'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { loadData, saveData } from './persist.ts'
import { exportJson, mergeData } from './transfer.ts'
=======
import { loadCounted, loadData, saveData } from './persist.ts'
import { exportJson, mergeData } from './transfer.ts'
import type { CopyMerge } from './copyMerge.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  refresh(): Promise<string>
}
=======
  refresh(): Promise<string>
  /** When Claude's copy was last merged in and how many records it brought; undefined until a read merges it in. */
  copyMerge: CopyMerge | undefined
}
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const { data, loaded, message, saveState, run, clearMessage, current, take, hasLoaded, isSaving, whenSaved } = useSavedData(store, SAVING, clock)
=======
/** A load that also records when Claude's copy was merged in, and what it brought. */
function counted(record: (merge: CopyMerge) => void) {
  return (store: TextStore, now: Date): Promise<PlannerData> => loadCounted(store, now).then((loaded) => {
    if (loaded.claude !== null) record({ at: now.toISOString(), changes: loaded.claude })
    return loaded.data
  })
}

/** Planner's data, loaded from `store`, saved after every change, and read again once a minute for changes made elsewhere. */
export function usePlanner(store: TextStore, clock: () => Date = systemClock): PlannerApi {
  const [copyMerge, setCopyMerge] = useState<CopyMerge | undefined>(undefined)
  const saving = useMemo(() => ({ ...SAVING, load: counted(setCopyMerge) }), [])
  const { data, loaded, message, saveState, run, clearMessage, current, take, hasLoaded, isSaving, whenSaved } = useSavedData(store, saving, clock)
>>>>>>> REPLACE
<<<<<<< SEARCH
      loadData(store, clock()).then((stored) => {
=======
      counted(setCopyMerge)(store, clock()).then((stored) => {
>>>>>>> REPLACE
<<<<<<< SEARCH
      .then(() => loadData(store, clock()))
=======
      .then(() => counted(setCopyMerge)(store, clock()))
>>>>>>> REPLACE
<<<<<<< SEARCH
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh }
=======
  return { data, loaded, today: todayString(clock()), message, saveState, run, clearMessage, refresh, copyMerge }
>>>>>>> REPLACE
```
