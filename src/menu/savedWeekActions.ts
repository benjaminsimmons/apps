import { deleteSavedWeek, pickSavedWeek, renameSavedWeek, saveWeek, updateSavedWeek } from './savedWeeks.ts'
import type { DateString } from './types.ts'
import type { Change } from './useMenu.ts'

/** Every change to the saved weeks. Each gives true when it worked. */
export interface SavedWeekActions {
  save(name: string): boolean
  update(id: string): boolean
  rename(id: string, name: string): boolean
  remove(id: string): boolean
  /** Picks its meals for a new week from `start`, or in this week when not given. */
  pick(id: string, start?: DateString): boolean
}

export function savedWeekActions(run: (change: Change) => boolean, makeId: () => string): SavedWeekActions {
  return {
    save(name) { const id = makeId(); return run((d, now) => saveWeek(d, name, now, id)) },
    update: (id) => run((d, now) => updateSavedWeek(d, id, now)),
    rename: (id, name) => run((d, now) => renameSavedWeek(d, id, name, now)),
    remove: (id) => run((d, now) => deleteSavedWeek(d, id, now)),
    pick: (id, start) => run((d, now) => pickSavedWeek(d, id, now, start)),
  }
}
