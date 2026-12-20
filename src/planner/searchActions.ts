import type { SavedSearch } from './types.ts'
import type { Change } from './usePlanner.ts'
import { addSearch, deleteSearch, editSearch, type SearchChanges } from './query.ts'

export interface SearchActions {
  /** Saves a new search with the id given, so the page can keep it chosen. */
  addSearch(search: Pick<SavedSearch, 'name' | 'done' | 'groups'> & SearchChanges, id: string): boolean
  editSearch(searchId: string, changes: SearchChanges): boolean
  deleteSearch(searchId: string): boolean
}

/** The actions on saved searches. Each runs one change and says whether it was made. */
export function searchActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): SearchActions {
  return {
    addSearch(search, id) {
      return run((data, now) => addSearch(data, search, id, now))
    },
    editSearch(searchId, changes) {
      return run((data, now) => editSearch(data, searchId, changes, now))
    },
    deleteSearch(searchId) {
      return run((data, now) => deleteSearch(data, searchId, now))
    },
  }
}
