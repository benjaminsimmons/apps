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

export function archivedListIds(data: PlannerData): Set<string> {
  if (!data.settings.extras) return new Set()
  const archived = new Set(live(data.areas).filter((a) => a.archived === true).map((a) => a.id))
  return new Set(live(data.lists).filter((l) => l.areaId != null && archived.has(l.areaId)).map((l) => l.id))
}

export function activeLists(data: PlannerData): PlannerList[] {
  const archived = archivedListIds(data)
  return liveLists(data).filter((l) => !archived.has(l.id))
}

export function activeTasks(data: PlannerData): Task[] {
  const archived = archivedListIds(data)
  return shownTasks(data).filter((t) => !archived.has(t.listId))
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
  const tasks = activeTasks(data)
  return tasks.filter(task => task.due === today)
}

export function importantTasks(data: PlannerData): Task[] {
  const tasks = activeTasks(data)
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
  const tasks = activeTasks(data)
  return tasks
    .filter(task => task.due !== null && !task.done)
    .slice()
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}

/** True when the task's title or notes hold `words`, ignoring case and the spaces around them; blank words match every task. */
export function hasWords(task: Task, words: string): boolean {
  const w = words.trim().toLowerCase()
  if (w === '') return true
  return task.title.toLowerCase().includes(w) || task.notes.toLowerCase().includes(w)
}

export function searchTasks(data: PlannerData, query: string): Task[] {
  if (query.trim() === '') return []
  return activeTasks(data).filter((task) => hasWords(task, query))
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
  const tasks = activeTasks(data)
  return tasks
    .filter(task => task.due !== null && !task.done && task.due < today)
    .slice()
    .sort((a, b) => {
      if (a.due === null) return 1
      if (b.due === null) return -1
      return a.due.localeCompare(b.due)
    })
}
