import type { ListSort, PlannerData, PlannerList } from './types.ts'
import { live } from '../shared/records.ts'
import { liveLists } from './views.ts'

export const MAX_NAME = 60

/** Thrown when a user's input is not allowed; `message` is shown to the user as written. */
export class PlannerError extends Error {}

/** A Planner with nothing in it. Its first list counts as never changed, so merging it into a file never replaces that file's own first list. */
export const emptyData: (now: Date) => PlannerData = () => ({
  version: 1,
  lists: [{ id: 'tasks', name: 'Tasks', areaId: null, updatedAt: new Date(0).toISOString() }],
  tasks: [],
  areas: [],
  plans: [],
  settings: { extras: false },
})

export function checkName(name: string, kind: string, taken: string[]): string {
  const trimmed = name.trim()
  if (trimmed === '') {
    throw new PlannerError('Give the ' + kind + ' a name.')
  }
  if (trimmed.length > MAX_NAME) {
    const cap = kind.charAt(0).toUpperCase() + kind.slice(1)
    throw new PlannerError(cap + ' names can be at most 60 characters.')
  }
  
  const lowerTrimmed = trimmed.toLowerCase()
  const article = ['a', 'e', 'i', 'o', 'u'].includes(kind[0].toLowerCase()) ? 'an' : 'a'
  for (const takenName of taken) {
    if (takenName.toLowerCase() === lowerTrimmed) {
      throw new PlannerError('You already have ' + article + ' ' + kind + ' called "' + takenName + '".')
    }
  }
  
  return trimmed
}

export function addList(data: PlannerData, name: string, id: string, now: Date): PlannerData {
  const listNames = live(data.lists).map(list => list.name)
  const checkedName = checkName(name, 'list', listNames)
  const newList: PlannerList = {
    id,
    name: checkedName,
    areaId: null,
    updatedAt: now.toISOString(),
  }
  
  return {
    ...data,
    lists: [...data.lists, newList],
  }
}

export function renameList(data: PlannerData, listId: string, name: string, now: Date): PlannerData {
  const list = data.lists.find(l => l.id === listId)
  if (!list || list.deleted) return data
  
  const otherLists = live(data.lists).filter(l => l.id !== listId)
  const listNames = otherLists.map(l => l.name)
  const checkedName = checkName(name, 'list', listNames)
  
  const updatedList = {
    ...list,
    name: checkedName,
    updatedAt: now.toISOString(),
  }
  
  const lists = data.lists.map(l => l.id === listId ? updatedList : l)
  
  return {
    ...data,
    lists,
  }
}

export function deleteList(data: PlannerData, listId: string, now: Date): PlannerData {
  const list = data.lists.find(l => l.id === listId)
  if (!list || list.deleted) return data
  
  const liveListsCount = live(data.lists).length
  if (liveListsCount <= 1) {
    throw new PlannerError('Keep at least one list.')
  }
  
  const updatedList = {
    ...list,
    deleted: true,
    updatedAt: now.toISOString(),
  }
  
  const lists = data.lists.map(l => l.id === listId ? updatedList : l)
  
  const tasks = data.tasks.map(task => {
    if (task.listId === listId && !task.deleted) {
      return {
        ...task,
        deleted: true,
        updatedAt: now.toISOString(),
      }
    }
    return task
  })
  
  return {
    ...data,
    lists,
    tasks,
  }
}

export function setListArea(data: PlannerData, listId: string, areaId: string | null, now: Date): PlannerData {
  const list = data.lists.find(l => l.id === listId)
  if (!list || list.deleted) return data
  
  const updatedList = {
    ...list,
    areaId,
    updatedAt: now.toISOString(),
  }
  
  const lists = data.lists.map(l => l.id === listId ? updatedList : l)
  
  return {
    ...data,
    lists,
  }
}

/** Sets how a list is sorted; `reverse` is kept only with a sort. */
export function setListSort(data: PlannerData, listId: string, sort: ListSort | null, now: Date, reverse = false): PlannerData {
  if (!live(data.lists).some((l) => l.id === listId)) return data
  const change = (l: PlannerList): PlannerList => {
    const changed: PlannerList = { ...l, sort, sortReverse: true, updatedAt: now.toISOString() }
    if (sort === null || !reverse) delete changed.sortReverse
    return changed
  }
  return { ...data, lists: data.lists.map((l) => (l.id === listId ? change(l) : l)) }
}

export function orderLists(data: PlannerData, listIds: string[], now: Date): PlannerData {
  const liveListsSet = new Set(liveLists(data).map(l => l.id))
  
  // Validate all list IDs exist
  for (const id of listIds) {
    if (!liveListsSet.has(id)) {
      throw new PlannerError('That list no longer exists.')
    }
  }
  
  // Check for duplicates
  const seen = new Set<string>()
  for (const id of listIds) {
    if (seen.has(id)) {
      throw new PlannerError('Name each list once.')
    }
    seen.add(id)
  }
  
  // Get all live lists
  const allLiveLists = liveLists(data)
  
  // Create a map of the ordered lists
  const orderedMap = new Map<string, number>()
  let rank = 1
  
  // First, add the specified lists in order
  for (const id of listIds) {
    orderedMap.set(id, rank++)
  }
  
  // Then, add the remaining live lists in their current order
  for (const list of allLiveLists) {
    if (!orderedMap.has(list.id)) {
      orderedMap.set(list.id, rank++)
    }
  }
  
  const updatedLists = data.lists.map(list => {
    if (list.deleted) return list
    const newRank = orderedMap.get(list.id)
    if (newRank === undefined) return list
    
    // Only update if rank changes
    if (list.rank !== newRank) {
      return {
        ...list,
        rank: newRank,
        updatedAt: now.toISOString(),
      }
    }
    
    return {
      ...list,
      rank: newRank,
    }
  })
  
  return {
    ...data,
    lists: updatedLists,
  }
}

export function moveList(data: PlannerData, listId: string, direction: 'up' | 'down', now: Date): PlannerData {
  const allLiveLists = liveLists(data)
  const index = allLiveLists.findIndex(l => l.id === listId)
  
  if (index === -1) return data
  
  let newIndex
  if (direction === 'up') {
    newIndex = index - 1
  } else {
    newIndex = index + 1
  }
  
  // Check if the move is valid
  if (newIndex < 0 || newIndex >= allLiveLists.length) return data
  
  const newOrder = allLiveLists.map((_, i) => {
    if (i === index) return allLiveLists[newIndex].id
    if (i === newIndex) return allLiveLists[index].id
    return allLiveLists[i].id
  })
  
  return orderLists(data, newOrder, now)
}
