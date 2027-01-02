import type { Condition, CustomField, FieldType, SavedSearch, PlannerData, PlannerList, Task, Area, FocusPlan, Settings, LayoutField } from './types.ts'
import { mergeRecords, touch, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'
import { liveFields, valueText } from './customFields.ts'
import { mergeUnknown, plainParts, touchUnknown, unknownParts, type Parts } from './unknownParts.ts'
import { mergeSettings, restoreSettings } from './viewSettings.ts'
import { isRepeatRule, repeatText } from './dates.ts'
import { readProposal } from './proposalShape.ts'
import { cleanAttachments } from './taskImages.ts'
import { readDecisions, readWork } from './workShape.ts'
import { keepQueue } from './outOfQueue.ts'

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

/** A custom field, of any type: one from a later version is kept and not shown. */
function cleanField(r: Raw): CustomField {
  const field: CustomField = { ...base(r), name: r.name as string, type: r.type as FieldType }
  if (Array.isArray(r.options)) field.options = r.options.filter((o): o is string => typeof o === 'string')
  else delete field.options
  if (typeof r.rank !== 'number' || !Number.isFinite(r.rank)) delete field.rank
  return field
}

/** A condition as written, with any part of the wrong type left out. */
function cleanCondition(r: Raw): Condition {
  const c = { ...r } as Raw
  for (const k of ['from', 'to']) if (typeof c[k] === 'number' && Number.isFinite(c[k])) c[k] = String(c[k])   // as Claude may write it
  for (const k of ['text', 'from', 'to']) if (k in c && typeof c[k] !== 'string') delete c[k]
  if ('values' in c) c.values = Array.isArray(c.values) ? c.values.filter((v): v is string => typeof v === 'string') : []
  if ('yes' in c && typeof c.yes !== 'boolean') delete c.yes
  return c as unknown as Condition
}

function cleanSearch(r: Raw): SavedSearch {
  const s = { ...base(r), name: r.name as string } as SavedSearch
  s.done = r.done === 'done' || r.done === 'all' ? r.done : 'open'
  s.groups = Array.isArray(r.groups) ? r.groups.filter(Array.isArray).map((g: unknown[]) => g.filter((c): c is Raw => isRaw(c) && typeof c.id === 'string' && typeof c.field === 'string').map(cleanCondition)) : []
  if (r.show !== 'list' && r.show !== 'grid') delete s.show
  if (r.layoutId !== null && typeof r.layoutId !== 'string') delete s.layoutId
  return s
}

function cleanStep(s: unknown): { id: string; title: string; done: boolean }[] {
  return isRaw(s) && typeof s.id === 'string' && typeof s.title === 'string' ? [{ ...s, id: s.id, title: s.title, done: s.done === true }] : []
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
  for (const k of ['specCards', 'branch'] as const) {
    const v = r[k]
    if (typeof v === 'string' && v.trim() !== '') task[k] = v
    else delete task[k]
  }
  if (!isRaw(r.custom)) delete task.custom
  if (r.waiting !== 'plan' && r.waiting !== 'build') delete task.waiting
  if (typeof r.layoutId !== 'string') delete task.layoutId
  const attachments = cleanAttachments(r.attachments)
  if (attachments === undefined) delete task.attachments
  else task.attachments = attachments
  const [work, decisions] = [readWork(r.work), readDecisions(r.decisions)]
  if (work === undefined) delete task.work
  else task.work = work
  if (decisions === undefined) delete task.decisions
  else task.decisions = decisions
  return task
}

// A field this version does not know is kept in the layout and not shown.
const isField = (f: unknown): f is LayoutField => typeof f === 'string'
const SETTINGS = ['extras', 'moveButtons', 'layouts', 'changed', 'repo']
function cleanSettings(s: Raw): Settings {
  const settings: Settings = { extras: s.extras === true, ...unknownParts(s, SETTINGS) }
  if (s.moveButtons === true) settings.moveButtons = true
  if (typeof s.repo === 'string' && s.repo.trim() !== '') settings.repo = s.repo
  if (Array.isArray(s.layouts)) {
    settings.layouts = s.layouts
      .filter((l): l is Raw => isRaw(l) && typeof l.id === 'string' && typeof l.name === 'string')
      .map((l) => ({ ...l, id: l.id as string, name: l.name as string, fields: Array.isArray(l.fields) ? l.fields.filter(isField) : [] }))
  }
  if (isRaw(s.changed)) {
    const times = Object.entries(s.changed).filter((e): e is [string, string] => typeof e[1] === 'string' && !Number.isNaN(Date.parse(e[1])))
    if (times.length > 0) settings.changed = Object.fromEntries(times.map(([k, v]) => [k, new Date(v).toISOString()]))
  }
  return settings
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

const PARTS = ['version', 'lists', 'tasks', 'areas', 'plans', 'fields', 'searches', 'proposals', 'settings']
/** The parts of the data this version does not know. */
const others = (data: PlannerData): Parts => unknownParts(data, PARTS)

export function parseJson(text: string): PlannerData {
  const raw = readObject(text)
  const { lists, tasks, areas, plans, fields, searches, proposals, settings } = raw   // consts, so the checks below narrow them
  if (raw.version !== 1 || !Array.isArray(lists) || !Array.isArray(tasks) || !Array.isArray(areas)
    || !Array.isArray(plans) || !isRaw(settings)) throw new PlannerError(NOT_BACKUP)
  return {
    version: 1,
    lists: lists.filter((r) => has(r, ['name'])).map(cleanList),
    tasks: tasks.filter((r) => has(r, ['listId', 'title'])).map(cleanTask),
    areas: areas.filter((r) => has(r, ['name'])).map(cleanArea),
    plans: plans.filter((r) => has(r, ['name', 'start', 'end'])).map(cleanPlan),
    ...(Array.isArray(fields) && { fields: fields.filter((r) => has(r, ['name', 'type'])).map(cleanField) }),
    ...(Array.isArray(searches) && { searches: searches.filter((r) => has(r, ['name'])).map(cleanSearch) }),
    ...(Array.isArray(proposals) && { proposals: proposals.map(readProposal).filter((p) => p !== null) }),
    settings: cleanSettings(settings),   // extras, plus layouts when the file has them
    ...unknownParts(raw, PARTS),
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
  const tasks = keepQueue(mergeRecords(mine.tasks, theirs.tasks), mine.tasks, theirs.tasks)
  return {
    version: 1,
    lists: withTaskLists(mergeRecords(mine.lists, theirs.lists), tasks),
    tasks,
    areas: mergeRecords(mine.areas, theirs.areas),
    plans: mergeRecords(mine.plans, theirs.plans),
    ...((mine.fields ?? theirs.fields) && { fields: mergeRecords(mine.fields ?? [], theirs.fields ?? []) }),
    ...((mine.searches ?? theirs.searches) && { searches: mergeRecords(mine.searches ?? [], theirs.searches ?? []) }),
    ...((mine.proposals ?? theirs.proposals) && { proposals: mergeRecords(mine.proposals ?? [], theirs.proposals ?? []) }),
    settings: mergeSettings(mine.settings, theirs.settings),
    ...mergeUnknown(others(mine), others(theirs)),
  }
}

/** The parts with no change times as `data` has them, so merging in Claude's copy never replaces the person's own. */
export function ownParts(data: PlannerData): Pick<PlannerData, 'settings'> {
  return { ...plainParts(others(data)), settings: data.settings }
}

export function restoreData(mine: PlannerData, backup: PlannerData, now: Date): PlannerData {
  const stamped = {
    ...backup,
    lists: backup.lists.map(l => touch({ ...l }, now)),
    tasks: backup.tasks.map(t => touch({ ...t }, now)),
    areas: backup.areas.map(a => touch({ ...a }, now)),
    plans: backup.plans.map(p => touch({ ...p }, now)),
    ...(backup.fields && { fields: backup.fields.map(f => touch(f, now)) }),
    ...(backup.searches && { searches: backup.searches.map(s => touch({ ...s }, now)) }),
    ...touchUnknown(others(backup), now),
  }
  
  return {
    ...mergeData(stamped, mine),
    settings: restoreSettings(mine.settings, backup.settings, now),
  }
}

export function exportCsv(data: PlannerData): string {
  const liveTasks = live(data.tasks)
  const fields = liveFields(data)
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
      task.completedAt || '',
      ...fields.map(f => valueText(f, task.custom?.[f.id])),
    ]
  })
  
  return toCsv([...CSV_HEADER, ...fields.map(f => f.name)], taskRows)
}
