import type { LayoutField, ListColour, ListShow, ListSort } from './types.ts'
import type { Change } from './usePlanner.ts'
import { addList, deleteList, renameList, setListArea, setListSort, orderLists } from './lists.ts'
import { addLayout, editLayout, deleteLayout, setListLayout } from './layouts.ts'
import { stampSettings } from './viewSettings.ts'
import { duplicateList } from './listCopy.ts'
import { setListColour } from './listColours.ts'
import { setListShow } from './listShow.ts'

export interface ListActions {
  /** Makes a list, in the area given if any. */
  addList(name: string, areaId?: string | null): boolean
  renameList(listId: string, name: string): boolean
  deleteList(listId: string): boolean
  /** Copies a list and its tasks still to do; gives the copy's id, or null when nothing was made. */
  duplicateList(listId: string): string | null
  listArea(listId: string, areaId: string | null): boolean
  /** Gives a list a colour, or takes it off with null. */
  listColour(listId: string, colour: ListColour | null): boolean
  /** Shows the list's tasks as a list or as a grid, remembered for that list. */
  listShow(listId: string, show: ListShow): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
  orderLists(ids: string[]): boolean
  listSort(listId: string, sort: ListSort | null, reverse?: boolean): boolean
  addLayout(name: string): boolean
  editLayout(layoutId: string, changes: { name?: string; fields?: LayoutField[] }): boolean
  deleteLayout(layoutId: string): boolean
  setListLayout(listId: string, layoutId: string | null): boolean
}

/** The actions on lists and task layouts. Each runs one change and says whether it was made. */
export function listActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ListActions {
  return {
    addList(name, areaId = null) {
      return run((data, now) => {
        const id = newId()
        const added = addList(data, name, id, now)
        return areaId === null ? added : setListArea(added, id, areaId, now)
      })
    },

    renameList(listId, name) {
      return run((data, now) => renameList(data, listId, name, now))
    },

    deleteList(listId) {
      return run((data, now) => deleteList(data, listId, now))
    },

    duplicateList(listId) {
      const id = newId()
      let made = false
      const worked = run((data, now) => {
        const next = duplicateList(data, listId, id, newId, now)
        made = next !== data
        return next
      })
      return worked && made ? id : null
    },

    listArea(listId, areaId) {
      return run((data, now) => setListArea(data, listId, areaId, now))
    },

    listColour(listId, colour) {
      return run((data, now) => setListColour(data, listId, colour, now))
    },

    listShow(listId, show) {
      return run((data, now) => setListShow(data, listId, show, now))
    },

    orderLists(ids) {
      return run((data, now) => orderLists(data, ids, now))
    },

    listSort(listId, sort, reverse) {
      return run((data, now) => setListSort(data, listId, sort, now, reverse))
    },

    addLayout(name) {
      return run((data, now) => stampSettings(data, addLayout(data, name, newId()), now))
    },

    editLayout(layoutId, changes) {
      return run((data, now) => stampSettings(data, editLayout(data, layoutId, changes), now))
    },

    deleteLayout(layoutId) {
      return run((data, now) => stampSettings(data, deleteLayout(data, layoutId, now), now))
    },

    setListLayout(listId, layoutId) {
      return run((data, now) => setListLayout(data, listId, layoutId, now))
    },
  }
}
