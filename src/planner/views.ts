import type { DateString, PlannerData, Task } from './types.ts'
import { live } from '../shared/records.ts'

function shownTasks(data: PlannerData): Task[] {
  const liveLists = new Set(live(data.lists).map(list => list.id))
  return data.tasks.filter(task => liveLists.has(task.listId) && !task.deleted)
}

export function liveLists(data: PlannerData) {
  return live(data.lists)
}

export function listTasks(data: PlannerData, listId: string) {
  return shownTasks(data).filter(task => task.listId === listId)
}

export function myDayTasks(data: PlannerData, today: DateString) {
  return shownTasks(data).filter(task => task.myDay === today)
}

export function importantTasks(data: PlannerData) {
  return shownTasks(data).filter(task => task.important && !task.done)
}

export function plannedTasks(data: PlannerData) {
  return shownTasks(data)
    .filter(task => task.due !== null && !task.done)
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}

export function searchTasks(data: PlannerData, query: string) {
  const trimmedQuery = query.trim()
  if (trimmedQuery === '') return []
  
  const lowerQuery = trimmedQuery.toLowerCase()
  return shownTasks(data).filter(task => 
    task.title.toLowerCase().includes(lowerQuery) || 
    task.notes.toLowerCase().includes(lowerQuery)
  )
}

export function splitDone(tasks: Task[]) {
  const open: Task[] = []
  const done: Task[] = []
  
  for (const task of tasks) {
    if (task.done) {
      done.push(task)
    } else {
      open.push(task)
    }
  }
  
  done.sort((a, b) => {
    if (a.completedAt === null) return 1
    if (b.completedAt === null) return -1
    return b.completedAt.localeCompare(a.completedAt)
  })
  
  return { open, done }
}

export function openCount(tasks: Task[]) {
  return tasks.filter(task => !task.done).length
}

export function overdueTasks(data: PlannerData, today: DateString) {
  return shownTasks(data)
    .filter(task => task.due !== null && !task.done && task.due < today)
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}
