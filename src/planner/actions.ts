import type { DateString, LayoutField, ListSort, Repeat } from './types.ts'
import type { Change } from './usePlanner.ts'
import type { TaskChanges } from './tasks.ts'
import type { PasteRow } from './paste.ts'
import type { BulkAction, BulkUndo } from './bulk.ts'
import { addTask, completeTask, deleteTask, editTask, moveTask } from './tasks.ts'
import { addList, deleteList, renameList, setListArea, setListSort, orderLists } from './lists.ts'
import { addStep, deleteStep, toggleStep, moveStep, orderSteps } from './steps.ts'
import { setExtras, setMoveButtons, setAreaArchived, addArea, deleteArea, renameArea, orderAreas, addPlan, finishPlan, setPlanDates } from './focus.ts'
import { applyPaste } from './paste.ts'
import { restoreData, parseJson } from './transfer.ts'
import { liveLists } from './views.ts'
import { todayString } from '../shared/dates.ts'
import { orderTasks, orderImportant } from './taskOrder.ts'
import { addLayout, editLayout, deleteLayout, setListLayout } from './layouts.ts'
import { applyBulk, undoBulk } from './bulk.ts'

export type View = 'my-day' | 'important' | 'planned' | 'list'

export interface Actions {
  addTask(view: View, listId: string | null, title: string, repeat?: Repeat): boolean
  toggle(taskId: string): boolean
  important(taskId: string): boolean
  myDay(taskId: string): boolean
  remove(taskId: string): boolean
  save(taskId: string, changes: TaskChanges): boolean
  addStep(taskId: string, title: string): boolean
  toggleStep(taskId: string, stepId: string): boolean
  deleteStep(taskId: string, stepId: string): boolean
  addSteps(taskId: string, titles: string[]): boolean
  addList(name: string): boolean
  renameList(listId: string, name: string): boolean
  deleteList(listId: string): boolean
  addArea(name: string): boolean
  deleteArea(areaId: string): boolean
  renameArea(areaId: string, name: string): boolean
  orderAreas(ids: string[]): boolean
  listArea(listId: string, areaId: string | null): boolean
  addPlan(name: string, goal: string, start: DateString, end: DateString): boolean
  finishPlan(planId: string): boolean
  planDates(planId: string, start: DateString, end: DateString): boolean
  extras(on: boolean): boolean
  moveButtons(on: boolean): boolean
  areaArchived(areaId: string, on: boolean): boolean
  importRows(rows: PasteRow[]): boolean
  restore(backupText: string): boolean
  move(taskId: string, direction: 'up' | 'down'): boolean
  /** Saves a new order for a list's open tasks, as a drag leaves it. */
  order(listId: string, ids: string[]): boolean
  /** Saves a new order for the lists, as a drag in the side panel leaves it. */
  orderLists(ids: string[]): boolean
  moveStep(taskId: string, stepId: string, direction: 'up' | 'down'): boolean
  orderSteps(taskId: string, ids: string[]): boolean
  orderImportant(ids: string[]): boolean
  addLayout(name: string): boolean
  editLayout(layoutId: string, changes: { name?: string; fields?: LayoutField[] }): boolean
  deleteLayout(layoutId: string): boolean
  setListLayout(listId: string, layoutId: string | null): boolean
  /** Makes the approved bulk changes as one change, and gives `keep` what is needed to undo it. */
  bulk(actions: BulkAction[], keep: (undo: BulkUndo) => void): boolean
  undoBulk(undo: BulkUndo): boolean
  listSort(listId: string, sort: ListSort | null): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
}

export function plannerActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): Actions {
  return {
    addTask(view, listId, title, repeat) {
      return run((data, now) => {
        const target = view === 'list' && listId !== null ? listId : liveLists(data)[0].id
        const extra: TaskChanges = {}
        switch (view) {
          case 'my-day':
            extra.due = todayString(now)
            break
          case 'important':
            extra.important = true
            break
          case 'planned':
            extra.due = todayString(now)
            break
        }
        if (repeat !== undefined && repeat !== 'none') extra.repeat = repeat
        return addTask(data, target, title, newId(), now, extra)
      })
    },

    toggle(taskId) {
      return run((data, now) => completeTask(data, taskId, newId(), now))
    },

    important(taskId) {
      return run((data, now) => {
        const task = data.tasks.find(t => t.id === taskId && !t.deleted)
        if (!task) return data
        return editTask(data, taskId, { important: !task.important }, now)
      })
    },

    myDay(taskId) {
      return run((data, now) => {
        const task = data.tasks.find(t => t.id === taskId && !t.deleted)
        if (!task) return data
        const today = todayString(now)
        return editTask(data, taskId, { myDay: task.myDay === today ? null : today }, now)
      })
    },

    remove(taskId) {
      return run((data, now) => deleteTask(data, taskId, now))
    },

    save(taskId, changes) {
      return run((data, now) => editTask(data, taskId, changes, now))
    },

    addStep(taskId, title) {
      return run((data, now) => addStep(data, taskId, title, newId(), now))
    },

    toggleStep(taskId, stepId) {
      return run((data, now) => toggleStep(data, taskId, stepId, now))
    },

    deleteStep(taskId, stepId) {
      return run((data, now) => deleteStep(data, taskId, stepId, now))
    },

    addSteps(taskId, titles) {
      return run((data, now) => {
        let result = data
        for (const title of titles) {
          result = addStep(result, taskId, title, newId(), now)
        }
        return result
      })
    },

    addList(name) {
      return run((data, now) => addList(data, name, newId(), now))
    },

    renameList(listId, name) {
      return run((data, now) => renameList(data, listId, name, now))
    },

    deleteList(listId) {
      return run((data, now) => deleteList(data, listId, now))
    },

    addArea(name) {
      return run((data, now) => addArea(data, name, newId(), now))
    },

    deleteArea(areaId) {
      return run((data, now) => deleteArea(data, areaId, now))
    },

    renameArea(areaId, name) {
      return run((data, now) => renameArea(data, areaId, name, now))
    },

    orderAreas(ids) {
      return run((data, now) => orderAreas(data, ids, now))
    },

    listArea(listId, areaId) {
      return run((data, now) => setListArea(data, listId, areaId, now))
    },

    addPlan(name, goal, start, end) {
      return run((data, now) => addPlan(data, name, goal, start, end, newId(), now))
    },

    finishPlan(planId) {
      return run((data, now) => finishPlan(data, planId, now))
    },

    planDates(planId, start, end) {
      return run((data, now) => setPlanDates(data, planId, start, end, now))
    },

    extras(on) {
      return run((data) => setExtras(data, on))
    },

    moveButtons(on) {
      return run((data) => setMoveButtons(data, on))
    },

    areaArchived(areaId, on) {
      return run((data, now) => setAreaArchived(data, areaId, on, now))
    },

    importRows(rows) {
      return run((data, now) => applyPaste(data, rows, newId, now))
    },

    restore(backupText) {
      return run((data, now) => restoreData(data, parseJson(backupText), now), true)
    },

    move(taskId, direction) {
      return run((data, now) => moveTask(data, taskId, direction, now))
    },

    order(listId, ids) {
      return run((data, now) => orderTasks(data, listId, ids, now))
    },

    orderLists(ids) {
      return run((data, now) => orderLists(data, ids, now))
    },

    moveStep(taskId, stepId, direction) {
      return run((data, now) => moveStep(data, taskId, stepId, direction, now))
    },

    orderSteps(taskId, ids) {
      return run((data, now) => orderSteps(data, taskId, ids, now))
    },

    orderImportant(ids) {
      return run((data, now) => orderImportant(data, ids, now))
    },

    addLayout(name) {
      return run((data) => addLayout(data, name, newId()))
    },

    editLayout(layoutId, changes) {
      return run((data) => editLayout(data, layoutId, changes))
    },

    deleteLayout(layoutId) {
      return run((data, now) => deleteLayout(data, layoutId, now))
    },

    setListLayout(listId, layoutId) {
      return run((data, now) => setListLayout(data, listId, layoutId, now))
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

    listSort(listId, sort) {
      return run((data, now) => setListSort(data, listId, sort, now))
    },

    completeTasks(ids) {
      return run((data, now) => data.tasks
        .filter((t) => ids.includes(t.id) && !t.done)
        .reduce((d, t) => completeTask(d, t.id, newId(), now), data))
    },

    moveTasks(ids, listId) {
      return run((data, now) => ids.reduce((d, id) => editTask(d, id, { listId }, now), data))
    },

    deleteTasks(ids) {
      return run((data, now) => ids.reduce((d, id) => deleteTask(d, id, now), data))
    },
  }
}
