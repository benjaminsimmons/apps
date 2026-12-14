import type { DateString, PlannerData, Task } from './types.ts'
import { live } from '../shared/records.ts'

function shownTasks(data: PlannerData): Task[] {
  const liveLists = new Set(live(data.lists).map(list => list.id))
  return live(data.tasks).filter(task => liveLists.has(task.listId))
}

export function liveLists(data: PlannerData): PlannerData['lists'] {
  return live(data.lists)
}

export function listTasks(data: PlannerData, listId: string): Task[] {
  const tasks = shownTasks(data).filter(task => task.listId === listId)
  
  return tasks.sort((a, b) => {
    // Tasks with no rank come after ranked ones
    if (a.rank === undefined && b.rank === undefined) return 0
    if (a.rank === undefined) return 1
    if (b.rank === undefined) return -1
    
    // Sort by rank, then by original order for tasks with same rank
    if (a.rank !== b.rank) {
      return a.rank - b.rank
    }
    
    // If ranks are equal, maintain original order
    return 0
  })
}

export function myDayTasks(data: PlannerData, today: DateString): Task[] {
  return shownTasks(data).filter(task => task.myDay === today)
}

export function importantTasks(data: PlannerData): Task[] {
  return shownTasks(data).filter(task => task.important && !task.done)
}

export function plannedTasks(data: PlannerData): Task[] {
  return shownTasks(data)
    .filter(task => task.due !== null && !task.done)
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      if (a.due !== b.due) {
        return a.due < b.due ? -1 : 1
      }
      return 0
    })
}

export function searchTasks(data: PlannerData, query: string): Task[] {
  const trimmedQuery = query.trim()
  if (!trimmedQuery) return []
  
  const lowerQuery = trimmedQuery.toLowerCase()
  
  return shownTasks(data).filter(task => {
    const lowerTitle = task.title.toLowerCase()
    const lowerNotes = task.notes.toLowerCase()
    
    // Check if the query appears in title or notes
    return (
      lowerTitle.includes(lowerQuery) ||
      lowerNotes.includes(lowerQuery)
    )
  })
}

export function splitDone(tasks: Task[]): { open: Task[]; done: Task[] } {
  const open: Task[] = []
  const done: Task[] = []
  
  for (const task of tasks) {
    if (task.done) {
      done.push(task)
    } else {
      open.push(task)
    }
  }
  
  // Sort done tasks by completedAt, latest first
  done.sort((a, b) => {
    if (a.completedAt === null) return 1
    if (b.completedAt === null) return -1
    return new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  })
  
  return { open, done }
}

export function openCount(tasks: Task[]): number {
  return tasks.filter(task => !task.done).length
}

export function overdueTasks(data: PlannerData, today: DateString): Task[] {
  return shownTasks(data)
    .filter(task => task.due !== null && !task.done && task.due < today)
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due < b.due ? -1 : 1
    })
}
