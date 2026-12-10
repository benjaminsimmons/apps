import type { PlannerData, PlannerList, Task, Area, FocusPlan, Repeat, Priority } from './types.ts'
import { mergeRecords, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'

export const CSV_HEADER: string[] = [
  'Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed'
]

export function exportJson(data: PlannerData): string {
  return JSON.stringify(data, null, 2)
}

function isRaw(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v)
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

export function parseJson(text: string): PlannerData {
  const raw = readObject(text)
  const { lists, tasks, areas, plans, settings } = raw
  
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) throw new PlannerError(NOT_BACKUP)
  
  const REPEATS: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
  const PRIORITIES: Priority[] = ['', 'high', 'medium', 'low']
  
  const has = (r: unknown, keys: string[]): r is Record<string, unknown> => 
    isRaw(r) && ['id', 'updatedAt', ...keys].every((k) => typeof r[k] === 'string')
  
  const textValue = (v: unknown, otherwise: string): string => (typeof v === 'string' ? v : otherwise)
  const textOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null)
  
  const base = (r: Record<string, unknown>) => {
    const rec: { id: string; updatedAt: string; deleted?: boolean } = { 
      id: r.id as string, 
      updatedAt: r.updatedAt as string 
    }
    if (typeof r.deleted === 'boolean') rec.deleted = r.deleted
    return rec
  }
  
  const cleanStep = (s: unknown) => {
    return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? 
      [{ id: s.id, title: s.title, done: s.done === true }] : []
  }
  
  const cleanTask = (r: unknown): Task | null => {
    if (!has(r, ['listId', 'title'])) return null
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
      notes: textValue(r.notes, ''),
      steps: Array.isArray(r.steps) ? r.steps.flatMap(cleanStep) : [],
      priority: PRIORITIES.find((x) => x === r.priority) ?? '',
      focusId: textOrNull(r.focusId),
      createdAt: textValue(r.createdAt, r.updatedAt as string),
      completedAt: textOrNull(r.completedAt),
    }
  }
  
  const cleanList = (r: unknown): PlannerList | null => {
    if (!has(r, ['name'])) return null
    return {
      ...base(r),
      name: r.name as string,
      areaId: typeof r.areaId === 'string' ? r.areaId : null,
    }
  }
  
  const cleanArea = (r: unknown): Area | null => {
    if (!has(r, ['name'])) return null
    return {
      ...base(r),
      name: r.name as string,
    }
  }
  
  const cleanPlan = (r: unknown): FocusPlan | null => {
    if (!has(r, ['name', 'start', 'end'])) return null
    return {
      ...base(r),
      name: r.name as string,
      goal: textValue(r.goal, ''),
      start: r.start as string,
      end: r.end as string,
      finished: r.finished === true,
    }
  }
  
  return {
    version: 1,
    lists: lists.filter(cleanList).map(cleanList).filter(Boolean) as PlannerList[],
    tasks: tasks.filter(cleanTask).map(cleanTask).filter(Boolean) as Task[],
    areas: areas.filter(cleanArea).map(cleanArea).filter(Boolean) as Area[],
    plans: plans.filter(cleanPlan).map(cleanPlan).filter(Boolean) as FocusPlan[],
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
  
  return {
    ...mergeData(stamped, mine),
    settings: mine.settings
  }
}

export function exportCsv(data: PlannerData): string {
  const taskRows: string[][] = []
  const liveTasks = live(data.tasks)
  
  for (const task of liveTasks) {
    const list = data.lists.find(l => l.id === task.listId && !l.deleted)
    if (!list) continue
    
    const steps = task.steps.map(s => `${s.done ? '[x]' : '[ ]'} ${s.title}`).join('; ')
    
    const planName = task.focusId 
      ? data.plans.find(p => p.id === task.focusId && !p.deleted)?.name || ''
      : ''
    
    taskRows.push([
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
      planName,
      task.createdAt,
      task.completedAt || ''
    ])
  }
  
  return toCsv(CSV_HEADER, taskRows)
}
