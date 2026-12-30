import type { Repeat } from './types.ts'
import type { Change } from './usePlanner.ts'
import type { TaskWhen } from './readTask.ts'
import { addTask, completeTask, deleteTask, editTask, moveTask, type TaskChanges } from './tasks.ts'
import { addStep, deleteStep, toggleStep, moveStep, orderSteps } from './steps.ts'
import { orderTasks, orderImportant } from './taskOrder.ts'
import { plannerOnly } from './plannerOnly.ts'
import { liveLists } from './views.ts'
import { todayString } from '../shared/dates.ts'

export type View = 'my-day' | 'important' | 'planned' | 'list'

export interface TaskActions {
  /** `when` is what the task's words said: a due date, reminder and repeat, in place of the page's own. */
  addTask(view: View, listId: string | null, title: string, repeat?: Repeat, when?: TaskWhen): boolean
  toggle(taskId: string): boolean
  important(taskId: string): boolean
  myDay(taskId: string): boolean
  remove(taskId: string): boolean
  save(taskId: string, changes: TaskChanges): boolean
  addStep(taskId: string, title: string): boolean
  toggleStep(taskId: string, stepId: string): boolean
  deleteStep(taskId: string, stepId: string): boolean
  addSteps(taskId: string, titles: string[]): boolean
  move(taskId: string, direction: 'up' | 'down'): boolean
  /** Saves a new order for a list's open tasks, as a drag leaves it. */
  order(listId: string, ids: string[]): boolean
  moveStep(taskId: string, stepId: string, direction: 'up' | 'down'): boolean
  orderSteps(taskId: string, ids: string[]): boolean
  orderImportant(ids: string[]): boolean
  /** Each of these three changes every task named, as one change. */
  completeTasks(ids: string[]): boolean
  moveTasks(ids: string[], listId: string): boolean
  deleteTasks(ids: string[]): boolean
  /** Makes one change, such as a priority, to several tasks in one save; a task that is gone is skipped. */
  editTasks(ids: string[], changes: TaskChanges): boolean
}

/** The actions on tasks and their steps. Each runs one change and says whether it was made. */
export function taskActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): TaskActions {
  return {
    addTask(view, listId, title, repeat, when) {
      return run((data, now) => {
        const target = view === 'list' && listId !== null ? listId : (liveLists(plannerOnly(data))[0] ?? liveLists(data)[0]).id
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
        Object.assign(extra, when)
        if (repeat !== undefined && repeat !== 'none') {
          extra.repeat = repeat
          delete extra.repeatRule
        }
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

    move(taskId, direction) {
      return run((data, now) => moveTask(data, taskId, direction, now))
    },

    order(listId, ids) {
      return run((data, now) => orderTasks(data, listId, ids, now))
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

    editTasks(ids, changes) {
      return run((data, now) => ids.reduce((d, id) => editTask(d, id, changes, now), data))
    },
  }
}
