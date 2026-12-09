import type { PlannerData, PlannerList } from './types.ts'
import { touch } from '../shared/records.ts'

export const MAX_NAME = 60

/** Thrown when a user's input is not allowed; `message` is shown to the user as written. */
export class PlannerError extends Error {}

function articleFor(kind: string): string {
  return /^[aeiou]/i.test(kind) ? 'an' : 'a'
}

export function checkName(name: string, kind: string, taken: string[]): string {
  const trimmed = name.trim()
  if (!trimmed) {
    throw new PlannerError('Give the ' + kind + ' a name.')
  }
  if (trimmed.length > MAX_NAME) {
    throw new PlannerError(kind.charAt(0).toUpperCase() + kind.slice(1) + ' names can be at most 60 characters.')
  }
  const lowerTrimmed = trimmed.toLowerCase()
  for (const takenName of taken) {
    if (takenName.toLowerCase() === lowerTrimmed) {
      throw new PlannerError('You already have ' + articleFor(kind) + ' ' + kind + ' called "' + takenName + '".')
    }
  }
  return trimmed
}

export function emptyData(now: Date): PlannerData {
  return {
    version: 1,
    lists: [
      {
        id: 'tasks',
        name: 'Tasks',
        areaId: null,
        updatedAt: now.toISOString()
      }
    ],
    tasks: [],
    areas: [],
    plans: [],
    settings: { extras: false }
  }
}

export function addList(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const takenNames = data.lists
    .filter(list => !list.deleted)
    .map(list => list.name)
  
  const checkedName = checkName(name, 'list', takenNames)
  
  const newList: PlannerList = {
    id,
    name: checkedName,
    areaId: null,
    updatedAt: now.toISOString()
  }
  
  return {
    ...data,
    lists: [...data.lists, touch(newList, now)]
  }
}

export function renameList(data: PlannerData, listId: string, name: string, now: Date): PlannerData {
  const listIndex = data.lists.findIndex(list => list.id === listId && !list.deleted)
  if (listIndex === -1) {
    return data
  }
  
  const list = data.lists[listIndex]
  
  const takenNames = data.lists
    .filter(otherList => !otherList.deleted && otherList.id !== listId)
    .map(otherList => otherList.name)
  
  const checkedName = checkName(name, 'list', takenNames)
  
  const updatedLists = [...data.lists]
  updatedLists[listIndex] = touch({ ...list, name: checkedName }, now)
  
  return {
    ...data,
    lists: updatedLists
  }
}

export function deleteList(data: PlannerData, listId: string, now: Date): PlannerData {
  const listIndex = data.lists.findIndex(list => list.id === listId && !list.deleted)
  if (listIndex === -1) {
    return data
  }
  
  const list = data.lists[listIndex]
  
  // Check if this is the last non-deleted list
  const nonDeletedCount = data.lists.filter(l => !l.deleted).length
  if (nonDeletedCount <= 1) {
    throw new PlannerError('Keep at least one list.')
  }
  
  const updatedLists = [...data.lists]
  updatedLists[listIndex] = touch({ ...list, deleted: true }, now)
  
  // Mark all tasks in this list as deleted
  const updatedTasks = data.tasks.map(task => {
    if (task.listId === listId) {
      return touch({ ...task, deleted: true }, now)
    }
    return task
  })
  
  return {
    ...data,
    lists: updatedLists,
    tasks: updatedTasks
  }
}

export function setListArea(data: PlannerData, listId: string, areaId: string | null, now: Date): PlannerData {
  const listIndex = data.lists.findIndex(list => list.id === listId && !list.deleted)
  if (listIndex === -1) {
    return data
  }
  
  const updatedLists = [...data.lists]
  updatedLists[listIndex] = touch({ ...updatedLists[listIndex], areaId }, now)
  
  return {
    ...data,
    lists: updatedLists
  }
}
