import type { DateString, PlannerData, PlannerList, Task } from './types.ts'
import { live } from '../shared/records.ts'

function shownTasks(data: PlannerData): Task[] {
  const liveLists = new Set(live(data.lists).map(list => list.id))
  return live(data.tasks).filter(task => liveLists.has(task.listId))
}

export function liveLists(data: PlannerData): PlannerList[] {
  const liveLists = live(data.lists)
  return liveLists.slice().sort((a, b) => {
    if (a.rank === undefined && b.rank === undefined) return 0
    if (a.rank === undefined) return 1
    if (b.rank === undefined) return -1
    return a.rank - b.rank
  })
}

export function listTasks(data: PlannerData, listId: string): Task[] {
  const tasks = shownTasks(data)
  const listTasks = tasks.filter(task => task.listId === listId)
  return listTasks.slice().sort((a, b) => {
    if (a.rank === undefined && b.rank === undefined) return 0
    if (a.rank === undefined) return 1
    if (b.rank === undefined) return -1
    return a.rank - b.rank
  })
}

export function myDayTasks(data: PlannerData, today: DateString): Task[] {
  const tasks = shownTasks(data)
  return tasks.filter(task => task.myDay === today)
}

export function importantTasks(data: PlannerData): Task[] {
  const tasks = shownTasks(data)
  return tasks
    .filter(task => task.important && !task.done)
    .slice()
    .sort((a, b) => {
      if (a.importantRank === undefined && b.importantRank === undefined) return 0
      if (a.importantRank === undefined) return 1
      if (b.importantRank === undefined) return -1
      return a.importantRank - b.importantRank
    })
}

export function plannedTasks(data: PlannerData): Task[] {
  const tasks = shownTasks(data)
  return tasks
    .filter(task => task.due !== null && !task.done)
    .slice()
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}

export function searchTasks(data: PlannerData, query: string): Task[] {
  const trimmedQuery = query.trim()
  if (trimmedQuery === '') return []
  
  const tasks = shownTasks(data)
  const lowerQuery = trimmedQuery.toLowerCase()
  
  return tasks.filter(task => 
    task.title.toLowerCase().includes(lowerQuery) || 
    task.notes.toLowerCase().includes(lowerQuery)
  )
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
  const tasks = shownTasks(data)
  return tasks
    .filter(task => task.due !== null && !task.done && task.due < today)
    .slice()
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}
