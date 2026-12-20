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
