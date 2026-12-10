import type { PlannerData, Task } from './types.ts'
import { mergeRecords, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'

export const CSV_HEADER = [
  'Title', 'List', 'Done', 'Due', 'Important', 'My Day',
  'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed'
]

export function exportJson(data: PlannerData): string {
  return JSON.stringify(data, null, 2)
}

function readObject(text: string) {
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      return value as Record<string, unknown>
    }
  } catch {
    // not JSON: falls through to the error below
  }
  throw new PlannerError('This file is not a Planner backup.')
}

function isRaw(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
}

function text(v: unknown, otherwise: string): string {
  return typeof v === 'string' ? v : otherwise
}

function textOrNull(v: unknown): string | null {
  return typeof v === 'string' ? v : null
}

function has(v: unknown, keys: string[]): v is Record<string, unknown> {
  return isRaw(v) && ['id', 'updatedAt', ...keys].every((k) => typeof v[k] === 'string')
}

const REPEATS = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly'] as const

const PRIORITIES = ['', 'high', 'medium', 'low'] as const

interface Rec {
  id: string
  updatedAt: string
  deleted?: boolean
}

function base(r: Record<string, unknown>): Rec {
  const rec: Rec = { id: r.id as string, updatedAt: r.updatedAt as string }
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
  }
}

function cleanList(r: Record<string, unknown>): { id: string; name: string; areaId: string | null; updatedAt: string; deleted?: boolean } {
  return {
    ...base(r),
    name: r.name as string,
    areaId: typeof r.areaId === 'string' ? r.areaId : null
  }
}

function cleanArea(r: Record<string, unknown>): { id: string; name: string; updatedAt: string; deleted?: boolean } {
  return {
    ...base(r),
    name: r.name as string
  }
}

function cleanPlan(r: Record<string, unknown>): { id: string; name: string; goal: string; start: string; end: string; finished: boolean; updatedAt: string; deleted?: boolean } {
  return {
    ...base(r),
    name: r.name as string,
    goal: text(r.goal, ''),
    start: r.start as string,
    end: r.end as string,
    finished: r.finished === true
  }
}

export function parseJson(text: string): PlannerData {
  const raw = readObject(text)
  const { lists, tasks, areas, plans, settings } = raw
  
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) {
    throw new PlannerError('This file is not a Planner backup.')
  }
  
  return {
    version: 1,
    lists: lists.filter((r) => has(r, ['name'])).map(cleanList),
    tasks: tasks.filter((r) => has(r, ['listId', 'title'])).map(cleanTask),
    areas: areas.filter((r) => has(r, ['name'])).map(cleanArea),
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    settings: { extras: settings.extras === true }
  }
}

export function mergeData(mine: PlannerData, theirs: PlannerData): PlannerData {
  return {
    version: 1,
    lists: mergeRecords(mine.lists, theirs.lists),
    tasks: mergeRecords(mine.tasks, theirs.tasks),
    areas: mergeRecords(mine.areas, theirs.areas),
    plans: mergeRecords(mine.plans, theirs.plans),
    settings: mine.settings
  }
}

export function restoreData(mine: PlannerData, backup: PlannerData, now: Date): PlannerData {
  const stamped = {
    ...backup,
    lists: backup.lists.map(l => ({ ...l, updatedAt: now.toISOString() })),
    tasks: backup.tasks.map(t => ({ ...t, updatedAt: now.toISOString() })),
    areas: backup.areas.map(a => ({ ...a, updatedAt: now.toISOString() })),
    plans: backup.plans.map(p => ({ ...p, updatedAt: now.toISOString() }))
  }
  return mergeData(mine, stamped)
}

export function exportCsv(data: PlannerData): string {
  const liveTasks = live(data.tasks)
  const listMap = new Map(data.lists.map(l => [l.id, l]))
  const planMap = new Map(data.plans.map(p => [p.id, p]))
  
  const rows: string[][] = liveTasks
    .filter(task => {
      const list = listMap.get(task.listId)
      return list && !list.deleted
    })
    .map(task => {
      const list = listMap.get(task.listId)!
      const plan = task.focusId ? planMap.get(task.focusId) : null
      
      const steps = task.steps.map(step => 
        `${step.done ? '[x]' : '[ ]'} ${step.title}`
      ).join('; ')
      
      return [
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
        task.completedAt || ''
      ]
    })
  
  return toCsv(CSV_HEADER, rows)
}
