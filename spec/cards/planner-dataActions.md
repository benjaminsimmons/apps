# planner dataActions.ts

**File:** `src/planner/dataActions.ts`
**Tests:** `tests/planner-dataActions.test.ts`
**Depends on:** `src/planner/usePlanner.ts`, `src/planner/paste.ts`, `src/planner/transfer.ts`, `src/planner/bulk.ts`

## Purpose
The actions on many records at once, for Planner's pages: pasted rows, a backup and bulk changes.

## Interface
```ts
export interface DataActions {
  importRows(rows: PasteRow[]): boolean
  restore(backupText: string): boolean
  /** Makes the approved bulk changes as one change, and gives `keep` what is needed to undo it. */
  bulk(actions: BulkAction[], keep: (undo: BulkUndo) => void): boolean
  undoBulk(undo: BulkUndo): boolean
}
export function dataActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): DataActions
```

## Rules
- **one-run**: every action calls `run` exactly once, with a change function, and returns what `run` returns. Ids for new records come from `newId()`, called inside the change function.
- **import-actions**: `importRows` is `applyPaste(d, rows, newId, now)`; `restore` is `restoreData(d, parseJson(backupText), now)` (from `transfer.ts`), so everything in the backup comes back as it was, and a file that is not a backup shows the message `'This file is not a Planner backup.'`. `restore` alone calls `run(change, true)`, so a restored backup may replace a saved file that could not be read; every other action calls `run(change)` with one argument.
- **bulk-actions**: `bulk` runs one change: `const after = applyBulk(d, actions, newId, now)` (from `bulk.ts`), then `keep({ before: d, after })`, then returns `after`; when `applyBulk` throws, `keep` is not called and nothing changes. `undoBulk` is `undoBulk(undo, d, now)` (Planner: bulk changes by asking Gemini, approved before they run).

## Out of scope
Reading a backup, which is in `transfer.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Change } from './usePlanner.ts'
import { applyPaste, type PasteRow } from './paste.ts'
import { restoreData, parseJson } from './transfer.ts'
import { applyBulk, undoBulk, type BulkAction, type BulkUndo } from './bulk.ts'

export interface DataActions {
  importRows(rows: PasteRow[]): boolean
  restore(backupText: string): boolean
  /** Makes the approved bulk changes as one change, and gives `keep` what is needed to undo it. */
  bulk(actions: BulkAction[], keep: (undo: BulkUndo) => void): boolean
  undoBulk(undo: BulkUndo): boolean
}

/** The actions on many records at once: pasted rows, a backup and bulk changes. Each runs one change and says whether it was made. */
export function dataActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): DataActions {
  return {
    importRows(rows) {
      return run((data, now) => applyPaste(data, rows, newId, now))
    },

    restore(backupText) {
      return run((data, now) => restoreData(data, parseJson(backupText), now), true)
    },

    bulk(actions, keep) {
      return run((data, now) => {
        const after = applyBulk(data, actions, newId, now)
        keep({ before: data, after })
        return after
      })
    },

    undoBulk(undo) {
      return run((data, now) => undoBulk(undo, data, now))
    },
  }
}
```
