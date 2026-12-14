import type { PlannerData, PlannerList, Task, Area, FocusPlan, Repeat, Priority } from './types.ts'
import { mergeRecords, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'

export const CSV_HEADER = [
  'Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed'
]

function isRaw(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function text(v: unknown, otherwise: string): string {
  return typeof v === 'string' ? v : otherwise
}

function textOrNull(v: unknown): string | null {
  return typeof v === 'string' ? v : null
}

function has(r: unknown, keys: string[]): r is Record<string, unknown> {
  return isRaw(r) && ['id', 'updatedAt', ...keys].every((k) => typeof r[k] === 'string')
}

const REPEATS: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const PRIORITIES: Priority[] = ['', 'high', 'medium', 'low']

function base(r: Record<string, unknown>): { id: string; updatedAt: string; deleted?: boolean } {
  const rec: { id: string; updatedAt: string; deleted?: boolean } = { 
    id: r.id as string, 
    updatedAt: r.updatedAt as string 
  }
  if (typeof r.deleted === 'boolean') rec.deleted = r.deleted
  return rec
}

function cleanStep(s: unknown): { id: string; title: string; done: boolean }[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' 
    ? [{ id: s.id, title: s.title, done: s.done === true }] 
    : []
}

function cleanTask(r: Record<string, unknown>): Task {
  return {
    ...base(r), 
    listId: r.listId as string, 
    title: r.title as string,
    done: r.done === true, 
    important: r.important === true,
    myDay: textOrNull(r.myDay), 
    due: textOrNull(r.due), 
    remind: textOrNull(r.remind),
    repeat: REPEATS.find((x) => x === r.repeat) ?? 'none', 
    notes: text(r.notes, ''),
    steps: Array.isArray(r.steps) ? r.steps.flatMap(cleanStep) : [],
    priority: PRIORITIES.find((x) => x === r.priority) ?? '', 
    focusId: textOrNull(r.focusId),
    createdAt: text(r.createdAt, r.updatedAt as string), 
    completedAt: textOrNull(r.completedAt),
    ...(typeof r.rank === 'number' && Number.isFinite(r.rank) ? { rank: r.rank } : {}),
  }
}

function cleanList(r: Record<string, unknown>): PlannerList {
  return {
    ...base(r),
    name: r.name as string,
    areaId: typeof r.areaId === 'string' ? r.areaId : null,
  }
}

function cleanArea(r: Record<string, unknown>): Area {
  return {
    ...base(r),
    name: r.name as string,
  }
}

function cleanPlan(r: Record<string, unknown>): FocusPlan {
  return {
    ...base(r),
    name: r.name as string,
    goal: text(r.goal, ''),
    start: r.start as string,
    end: r.end as string,
    finished: r.finished === true,
  }
}

const NOT_BACKUP = 'This file is not a Planner backup.'

function readObject(text: string): Record<string, unknown> {
  try {
    const value: unknown = JSON.parse(text)
    if (isRaw(value)) return value
  } catch {
    // not JSON: falls through to the error below
  }
  throw new PlannerError(NOT_BACKUP)
}

export function exportJson(data: PlannerData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): PlannerData {
  const raw = readObject(text)
  const { lists, tasks, areas, plans, settings } = raw
  
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) throw new PlannerError(NOT_BACKUP)
    
  return {
    version: 1,
    lists: lists.filter((r) => has(r, ['name'])).map(cleanList),
    tasks: tasks.filter((r) => has(r, ['listId', 'title'])).map(cleanTask),
    areas: areas.filter((r) => has(r, ['name'])).map(cleanArea),
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    settings: { extras: settings.extras === true },
  }
}

export function mergeData(mine: PlannerData, theirs: PlannerData): PlannerData {
  return {
    version: 1,
    lists: mergeRecords(mine.lists, theirs.lists),
    tasks: mergeRecords(mine.tasks, theirs.tasks),
    areas: mergeRecords(mine.areas, theirs.areas),
    plans: mergeRecords(mine.plans, theirs.plans),
    settings: mine.settings,
  }
}

export function restoreData(mine: PlannerData, backup: PlannerData, now: Date): PlannerData {
  const stamped = {
    ...backup,
    lists: backup.lists.map(l => ({ ...l, updatedAt: now.toISOString() })),
    tasks: backup.tasks.map(t => ({ ...t, updatedAt: now.toISOString() })),
    areas: backup.areas.map(a => ({ ...a, updatedAt: now.toISOString() })),
    plans: backup.plans.map(p => ({ ...p, updatedAt: now.toISOString() })),
  }
  
  return {
    ...mergeData(stamped, mine),
    settings: mine.settings,
  }
}

export function exportCsv(data: PlannerData): string {
  const liveTasks = live(data.tasks)
  const liveLists = live(data.lists)
  const livePlans = live(data.plans)
  
  const listMap = new Map(liveLists.map(list => [list.id, list]))
  const planMap = new Map(livePlans.map(plan => [plan.id, plan]))
  
  const rows: string[][] = []
  
  for (const task of liveTasks) {
    const list = listMap.get(task.listId)
    if (!list) continue
    
    const plan = task.focusId ? planMap.get(task.focusId) : null
    
    const steps = task.steps.map(step => 
      `${step.done ? '[x]' : '[ ]'} ${step.title}`
    ).join('; ')
    
    rows.push([
      task.title,
      list.name,
      task.done ? 'yes' : 'no',
      task.due || '',
      task.important ? 'yes' : 'no',
      task.myDay || '',
      task.repeat === 'none' ? '' : task.repeat,
      task.notes,
      steps,
      task.priority,
      plan?.name || '',
      task.createdAt,
      task.completedAt || '',
    ])
  }
  
  return toCsv(CSV_HEADER, rows)
}
