import type { PlannerData } from './types.ts'
import type { BulkAction, BulkUndo } from './bulkTypes.ts'
import { addList, deleteList, orderLists, renameList, setListArea } from './lists.ts'
import { addTask, deleteTask, editTask } from './tasks.ts'
import { applyTaskFields } from './bulkTaskFields.ts'
import { addStep } from './steps.ts'
import { live } from '../shared/records.ts'
import { addProposal } from './proposals.ts'

export function applyBulk(data: PlannerData, actions: BulkAction[], newId: () => string, now: Date): PlannerData {
  let d = data

  for (const a of actions) {
    switch (a.kind) {
      case 'addTask': {
        d = addTask(d, a.list, a.title, newId(), now, a.due ? { due: a.due } : undefined)
        break
      }

      case 'editTask': {
        d = applyTaskFields(d, a.task, a, newId, now)
        break
      }

      case 'setListArea': {
        d = setListArea(d, a.list, a.area, now)
        break
      }

      case 'moveTask': {
        d = editTask(d, a.task, { listId: a.list }, now)
        break
      }

      case 'deleteTask': {
        d = deleteTask(d, a.task, now)
        break
      }

      case 'addList': {
        d = addList(d, a.name, newId(), now)
        break
      }

      case 'renameList': {
        d = renameList(d, a.list, a.name, now)
        break
      }

      case 'deleteList': {
        d = deleteList(d, a.list, now)
        break
      }

      case 'mergeLists': {
        // Move tasks first
        const tasksToMove = live(d.tasks).filter((t) => t.listId === a.from && !t.deleted)
        for (const task of tasksToMove) {
          d = editTask(d, task.id, { listId: a.into }, now)
        }
        // Then delete the from list
        d = deleteList(d, a.from, now)
        break
      }

      case 'mergeTasks': {
        const intoTask = d.tasks.find((t) => t.id === a.into && !t.deleted)
        if (!intoTask) break

        let notes = intoTask.notes
        let custom = intoTask.custom

        // Process tasks in order to maintain correct step order
        for (const id of a.tasks) {
          const t = d.tasks.find((x) => x.id === id)
          if (t === undefined) continue
          d = addStep(d, a.into, t.title, newId(), now)
          for (const st of t.steps) d = addStep(d, a.into, st.title, newId(), now)

          // The merged task's custom values fill in the ones this task does not have.
          if (t.custom) custom = { ...t.custom, ...custom }

          // Add notes
          if (t.notes) {
            if (notes) {
              notes += '\n\n' + t.title + ': ' + t.notes
            } else {
              notes = t.title + ': ' + t.notes
            }
          }
        }

        // Update the into task's notes
        d = editTask(d, a.into, { notes }, now)
        if (custom) d = { ...d, tasks: d.tasks.map((t) => (t.id === a.into ? { ...t, custom } : t)) }

        // Delete merged tasks
        for (const id of a.tasks) {
          if (id === a.into) continue
          d = deleteTask(d, id, now)
        }
        break
      }

      case 'orderLists': {
        d = orderLists(d, a.lists, now)
        break
      }

      case 'propose': {
        d = addProposal(d, a.change, a.why, newId(), now, 'gemini')
        break
      }
    }
  }

  return d
}

function putBack<T extends { id: string; updatedAt: string; deleted?: boolean }>(before: T[], after: T[], current: T[], stamp: string): T[] {
  const was = new Map(before.map((r) => [r.id, r]))
  const out = [...current]
  for (const a of after) {
    const b = was.get(a.id)
    if (b && JSON.stringify(b) === JSON.stringify(a)) continue
    const back: T = b ? { ...b, updatedAt: stamp } : { ...(current.find((r) => r.id === a.id) ?? a), deleted: true, updatedAt: stamp }
    const i = out.findIndex((r) => r.id === a.id)
    if (i >= 0) out[i] = back
    else out.push(back)
  }
  return out
}

export function undoBulk(undo: BulkUndo, current: PlannerData, now: Date): PlannerData {
  const stamp = now.toISOString()
  return {
    ...current,
    lists: putBack(undo.before.lists, undo.after.lists, current.lists, stamp),
    tasks: putBack(undo.before.tasks, undo.after.tasks, current.tasks, stamp),
    ...(undo.after.proposals !== undefined && { proposals: putBack(undo.before.proposals ?? [], undo.after.proposals, current.proposals ?? [], stamp) }),
  }
}
