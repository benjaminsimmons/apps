import { rerank } from './order.ts'
import type { PlannerData } from './types.ts'
import { listTasks, splitDone } from './views.ts'

/** `ids` is every open task of the list, in the new order. */
export function orderTasks(data: PlannerData, listId: string, ids: string[], now: Date): PlannerData {
  const tasks = listTasks(data, listId)
  const { open } = splitDone(tasks)
  
  // Check that ids contains exactly the open task ids, once each
  const openIds = open.map(t => t.id)
  if (openIds.length !== ids.length) {
    throw new Error('Name each open task in the list once.')
  }
  
  const idSet = new Set(ids)
  for (const id of openIds) {
    if (!idSet.has(id)) {
      throw new Error('Name each open task in the list once.')
    }
    idSet.delete(id)
  }
  
  if (idSet.size > 0) {
    throw new Error('Name each open task in the list once.')
  }
  
  const stamp = now.toISOString()
  const ranked = rerank(open, ids, stamp)
  
  // Create a new tasks array with the reordered tasks
  const newTasks = data.tasks.map(task => {
    const rankedTask = ranked.find(t => t.id === task.id)
    if (rankedTask) {
      return rankedTask
    }
    return task
  })
  
  return { ...data, tasks: newTasks }
}
