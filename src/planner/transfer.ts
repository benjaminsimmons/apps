import type { PlannerData, PlannerList, Task, Area, FocusPlan, Settings, LayoutField } from './types.ts'
import { mergeRecords, touch, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'
import { ALL_FIELDS } from './layouts.ts'
import { isRepeatRule, repeatText } from './dates.ts'

export const CSV_HEADER = ['Title', 'List', 'Done', 'Due', 'Important', 'My Day', 'Repeat', 'Notes', 'Steps', 'Priority', 'Focus plan', 'Created', 'Completed']

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const text = (v: unknown, otherwise: string): string => (typeof v === 'string' ? v : otherwise)
const textOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null)
const has = (v: unknown, keys: string[]): v is Raw => isRaw(v) && ['id', 'updatedAt', ...keys].every((k) => typeof v[k] === 'string')
const REPEATS: ('none' | 'daily' | 'weekdays' | 'weekly' | 'monthly' | 'yearly')[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
const PRIORITIES: ('' | 'high' | 'medium' | 'low')[] = ['', 'high', 'medium', 'low']

/** A record's common fields, plus any fields the app does not know, kept as they are. */
type Rec = { id: string; updatedAt: string; deleted?: boolean; [key: string]: unknown }
function base(r: Raw): Rec {
  // Fields the app does not know are kept as they are, so other apps and Claude can add their own.
  const { deleted, ...rest } = r
  const rec: Rec = { ...rest, id: r.id as string, updatedAt: r.updatedAt as string }
  if (typeof deleted === 'boolean') rec.deleted = deleted
  return rec
}

function cleanList(r: Raw): PlannerList {
  const list: PlannerList = {
    ...base(r),
    name: r.name as string,
    areaId: typeof r.areaId === 'string' ? r.areaId : null,
  }
  return list
}

function cleanArea(r: Raw): Area {
  const area: Area = {
    ...base(r),
    name: r.name as string,
  }
  return area
}

function cleanPlan(r: Raw): FocusPlan {
  const plan: FocusPlan = {
    ...base(r),
    name: r.name as string,
    goal: text(r.goal, ''),
    start: r.start as string,
    end: r.end as string,
    finished: r.finished === true,
  }
  return plan
}

function cleanStep(s: unknown): { id: string; title: string; done: boolean }[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? [{ id: s.id, title: s.title, done: s.done === true }] : []
}

function cleanTask(r: Raw): Task {
  const task: Task = {
    ...base(r), listId: r.listId as string, title: r.title as string,
    done: r.done === true, important: r.important === true,
    myDay: textOrNull(r.myDay), due: textOrNull(r.due), remind: textOrNull(r.remind),
    repeat: REPEATS.find((x) => x === r.repeat) ?? 'none', notes: text(r.notes, ''),
    steps: Array.isArray(r.steps) ? r.steps.flatMap(cleanStep) : [],
    priority: PRIORITIES.find((x) => x === r.priority) ?? '', focusId: textOrNull(r.focusId),
    createdAt: text(r.createdAt, r.updatedAt as string), completedAt: textOrNull(r.completedAt),
  }
  if (r.repeat === 'custom' && isRepeatRule(r.repeatRule)) { task.repeat = 'custom'; task.repeatRule = r.repeatRule }
  else delete task.repeatRule
  if (typeof r.rank === 'number' && Number.isFinite(r.rank)) task.rank = r.rank
  else delete task.rank
  if (typeof r.doneWhen === 'string' && r.doneWhen.trim() !== '') task.doneWhen = r.doneWhen
  else delete task.doneWhen
  return task
}

const isField = (f: unknown): f is LayoutField => typeof f === 'string' && (ALL_FIELDS as string[]).includes(f)
function cleanSettings(s: Raw): Settings {
  const settings: Settings = { extras: s.extras === true }
  if (s.moveButtons === true) settings.moveButtons = true
  if (Array.isArray(s.layouts)) {
    settings.layouts = s.layouts
      .filter((l): l is Raw => isRaw(l) && typeof l.id === 'string' && typeof l.name === 'string')
      .map((l) => ({ id: l.id as string, name: l.name as string, fields: Array.isArray(l.fields) ? l.fields.filter(isField) : [] }))
  }
  if (typeof s.updatedAt === 'string' && !Number.isNaN(Date.parse(s.updatedAt))) settings.updatedAt = s.updatedAt
  return settings
}

/** True for settings nobody has changed, as in an empty Planner. */
function untouched(s: Settings): boolean {
  return s.updatedAt === undefined && !s.extras && s.moveButtons !== true && (s.layouts ?? []).length === 0
}

/** The settings changed last. Files from before the time was kept have none: there, settings never changed lose to settings that were. */
function newerSettings(mine: Settings, theirs: Settings): Settings {
  const [a, b] = [mine.updatedAt ?? '', theirs.updatedAt ?? '']
  if (a !== b) return a > b ? mine : theirs
  return untouched(mine) ? theirs : mine
}

const NOT_BACKUP = 'This file is not a Planner backup.'
function readObject(text: string): Raw {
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
  const { lists, tasks, areas, plans, settings } = raw   // consts, so the checks below narrow them
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) throw new PlannerError(NOT_BACKUP)
  return {
    version: 1,
    lists: lists.filter((r) => has(r, ['name'])).map(cleanList),
    tasks: tasks.filter((r) => has(r, ['listId', 'title'])).map(cleanTask),
    areas: areas.filter((r) => has(r, ['name'])).map(cleanArea),
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    settings: cleanSettings(settings),   // extras, plus layouts when the file has them
  }
}

export function exportJson(data: PlannerData): string {
  return JSON.stringify(data, null, 2)
}

/** Brings back a deleted list that still has live tasks, just later than its deletion, so a merge never hides a task. */
function withTaskLists(lists: PlannerList[], tasks: Task[]): PlannerList[] {
  const used = new Set(live(tasks).map((t) => t.listId))
  return lists.map((l) => (l.deleted === true && used.has(l.id) ? { ...l, deleted: undefined, updatedAt: new Date((Date.parse(l.updatedAt) || 0) + 1).toISOString() } : l))
}

export function mergeData(mine: PlannerData, theirs: PlannerData): PlannerData {
  const tasks = mergeRecords(mine.tasks, theirs.tasks)
  return {
    version: 1,
    lists: withTaskLists(mergeRecords(mine.lists, theirs.lists), tasks),
    tasks,
    areas: mergeRecords(mine.areas, theirs.areas),
    plans: mergeRecords(mine.plans, theirs.plans),
    settings: newerSettings(mine.settings, theirs.settings)
  }
}

export function restoreData(mine: PlannerData, backup: PlannerData, now: Date): PlannerData {
  const stamped = {
    ...backup,
    lists: backup.lists.map(l => touch({ ...l }, now)),
    tasks: backup.tasks.map(t => touch({ ...t }, now)),
    areas: backup.areas.map(a => touch({ ...a }, now)),
    plans: backup.plans.map(p => touch({ ...p }, now))
  }
  
  return {
    ...mergeData(stamped, mine),
    settings: untouched(mine.settings) ? backup.settings : mine.settings
  }
}

export function exportCsv(data: PlannerData): string {
  const liveTasks = live(data.tasks)
  const taskRows = liveTasks.map(task => {
    const list = data.lists.find(l => l.id === task.listId && !l.deleted)
    const plan = data.plans.find(p => p.id === task.focusId)
    
    const steps = task.steps.map(step => (step.done ? '[x]' : '[ ]') + ' ' + step.title).join('; ')
    
    let repeat = task.repeat === 'none' ? '' : task.repeat
    if (task.repeat === 'custom' && task.repeatRule) {
      repeat = repeatText(task.repeatRule)
    }
    
    return [
      task.title,
      list ? list.name : '',
      task.done ? 'yes' : 'no',
      task.due || '',
      task.important ? 'yes' : 'no',
      task.myDay || '',
      repeat,
      task.notes,
      steps,
      task.priority,
      plan ? plan.name : '',
      task.createdAt,
      task.completedAt || ''
    ]
  })
  
  return toCsv(CSV_HEADER, taskRows)
}
