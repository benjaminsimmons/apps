import type { PlannerData, Task, PlannerList, Area, FocusPlan, Repeat, Priority } from './types.ts'
import { mergeRecords, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'

export const CSV_HEADER = [
  'Title',
  'List',
  'Done',
  'Due',
  'Important',
  'My Day',
  'Repeat',
  'Notes',
  'Steps',
  'Priority',
  'Focus plan',
  'Created',
  'Completed'
]

export function exportJson(data: PlannerData): string {
  return JSON.stringify(data, null, 2)
}

export function parseJson(text: string): PlannerData {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new PlannerError('This file is not a Planner backup.')
  }

  if (
    !parsed ||
    typeof parsed !== 'object' ||
    (parsed as any).version !== 1 ||
    !Array.isArray((parsed as any).lists) ||
    !Array.isArray((parsed as any).tasks) ||
    !Array.isArray((parsed as any).areas) ||
    !Array.isArray((parsed as any).plans) ||
    typeof (parsed as any).settings !== 'object' ||
    (parsed as any).settings === null
  ) {
    throw new PlannerError('This file is not a Planner backup.')
  }

  const settings = parsed.settings
  const extras = typeof settings.extras === 'boolean' ? settings.extras : false

  // Helper function to check if a record has required fields
  const hasRequiredFields = (r: unknown, requiredKeys: string[]): r is Record<string, unknown> => {
    return typeof r === 'object' && r !== null && requiredKeys.every(key => typeof (r as any)[key] === 'string')
  }

  // Helper function to get a string value or default
  const getString = (value: unknown, defaultValue: string): string => {
    return typeof value === 'string' ? value : defaultValue
  }

  // Helper function to get a string or null
  const getStringOrNull = (value: unknown): string | null => {
    return typeof value === 'string' ? value : null
  }

  // Helper function to check if repeat is valid
  const REPEATS: Repeat[] = ['none', 'daily', 'weekdays', 'weekly', 'monthly', 'yearly']
  const isValidRepeat = (repeat: unknown): repeat is Repeat => {
    return REPEATS.includes(repeat as Repeat)
  }

  // Helper function to check if priority is valid
  const PRIORITIES: Priority[] = ['', 'high', 'medium', 'low']
  const isValidPriority = (priority: unknown): priority is Priority => {
    return PRIORITIES.includes(priority as Priority)
  }

  // Clean list
  const cleanList = (r: unknown): PlannerList | null => {
    if (!hasRequiredFields(r, ['id', 'updatedAt', 'name'])) return null
    return {
      id: r.id as string,
      name: r.name as string,
      areaId: typeof r.areaId === 'string' ? r.areaId : null,
      updatedAt: r.updatedAt as string,
      deleted: typeof r.deleted === 'boolean' ? r.deleted : undefined
    }
  }

  // Clean task
  const cleanTask = (r: unknown): Task | null => {
    if (!hasRequiredFields(r, ['id', 'updatedAt', 'listId', 'title'])) return null
    
    const steps = Array.isArray(r.steps)
      ? (r.steps as any[])
          .filter((s) => typeof s === 'object' && s !== null && typeof s.id === 'string' && typeof s.title === 'string')
          .map((s) => ({
            id: s.id,
            title: s.title,
            done: s.done === true
          }))
      : []
    
    return {
      id: r.id as string,
      listId: r.listId as string,
      title: r.title as string,
      done: r.done === true,
      important: r.important === true,
      myDay: getStringOrNull(r.myDay),
      due: getStringOrNull(r.due),
      remind: getStringOrNull(r.remind),
      repeat: isValidRepeat(r.repeat) ? r.repeat : 'none',
      notes: getString(r.notes, ''),
      steps,
      priority: isValidPriority(r.priority) ? r.priority : '',
      focusId: getStringOrNull(r.focusId),
      createdAt: getString(r.createdAt, r.updatedAt as string),
      completedAt: getStringOrNull(r.completedAt),
      updatedAt: r.updatedAt as string,
      deleted: typeof r.deleted === 'boolean' ? r.deleted : undefined
    }
  }

  // Clean area
  const cleanArea = (r: unknown): Area | null => {
    if (!hasRequiredFields(r, ['id', 'updatedAt', 'name'])) return null
    return {
      id: r.id as string,
      name: r.name as string,
      updatedAt: r.updatedAt as string,
      deleted: typeof r.deleted === 'boolean' ? r.deleted : undefined
    }
  }

  // Clean plan
  const cleanPlan = (r: unknown): FocusPlan | null => {
    if (!hasRequiredFields(r, ['id', 'updatedAt', 'name', 'start', 'end'])) return null
    return {
      id: r.id as string,
      name: r.name as string,
      goal: getString(r.goal, ''),
      start: r.start as string,
      end: r.end as string,
      finished: r.finished === true,
      updatedAt: r.updatedAt as string,
      deleted: typeof r.deleted === 'boolean' ? r.deleted : undefined
    }
  }

  const lists = (parsed.lists as unknown[])
    .filter((r) => typeof r === 'object' && r !== null && hasRequiredFields(r, ['id', 'updatedAt', 'name']))
    .map(cleanList)
    .filter((list): list is PlannerList => list !== null)

  const tasks = (parsed.tasks as unknown[])
    .filter((r) => typeof r === 'object' && r !== null && hasRequiredFields(r, ['id', 'updatedAt', 'listId', 'title']))
    .map(cleanTask)
    .filter((task): task is Task => task !== null)

  const areas = (parsed.areas as unknown[])
    .filter((r) => typeof r === 'object' && r !== null && hasRequiredFields(r, ['id', 'updatedAt', 'name']))
    .map(cleanArea)
    .filter((area): area is Area => area !== null)

  const plans = (parsed.plans as unknown[])
    .filter((r) => typeof r === 'object' && r !== null && hasRequiredFields(r, ['id', 'updatedAt', 'name', 'start', 'end']))
    .map(cleanPlan)
    .filter((plan): plan is FocusPlan => plan !== null)

  return {
    version: 1,
    lists,
    tasks,
    areas,
    plans,
    settings: { extras }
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

export function exportCsv(data: PlannerData): string {
  const liveTasks = live(data.tasks)
  const liveLists = new Map(live(data.lists).map(list => [list.id, list]))
  const livePlans = new Map(live(data.plans).map(plan => [plan.id, plan]))

  const rows: string[][] = []

  for (const task of liveTasks) {
    const list = liveLists.get(task.listId)
    if (!list) continue

    const steps = task.steps.map(step => `${step.done ? '[x]' : '[ ]'} ${step.title}`).join('; ')
    const planName = task.focusId && livePlans.has(task.focusId) ? livePlans.get(task.focusId)!.name : ''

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
      planName,
      task.createdAt,
      task.completedAt || ''
    ])
  }

  return toCsv(CSV_HEADER, rows)
}
