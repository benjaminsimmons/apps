import { rerank } from './order.ts'
import type { PlannerData } from './types.ts'
import { importantTasks, listTasks, splitDone } from './views.ts'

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

/** `ids` is every task shown in Important, in the new order. */
export function orderImportant(data: PlannerData, ids: string[], now: Date): PlannerData {
  const important = importantTasks(data)
  
  // Check that ids contains exactly the important task ids, once each
  const importantIds = important.map(t => t.id)
  if (importantIds.length !== ids.length) {
    throw new Error('Name each important task once.')
  }
  
  const idSet = new Set(ids)
  for (const id of importantIds) {
    if (!idSet.has(id)) {
      throw new Error('Name each important task once.')
    }
    idSet.delete(id)
  }
  
  if (idSet.size > 0) {
    throw new Error('Name each important task once.')
  }
  
  const stamp = now.toISOString()
  const ranked = rerank(important, ids, stamp, 'importantRank')
  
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
