import type { PlannerData, Settings } from './types.ts'
import { mergeRecords, live } from '../shared/records.ts'
import { toCsv } from '../shared/csv.ts'
import { PlannerError } from './lists.ts'

export const CSV_HEADER: string[] = [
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
    typeof parsed !== 'object' ||
    parsed === null ||
    !('version' in parsed) ||
    parsed.version !== 1 ||
    !('lists' in parsed) ||
    !Array.isArray(parsed.lists) ||
    !('tasks' in parsed) ||
    !Array.isArray(parsed.tasks) ||
    !('areas' in parsed) ||
    !Array.isArray(parsed.areas) ||
    !('plans' in parsed) ||
    !Array.isArray(parsed.plans) ||
    !('settings' in parsed) ||
    typeof parsed.settings !== 'object' ||
    parsed.settings === null
  ) {
    throw new PlannerError('This file is not a Planner backup.')
  }

  const settings = parsed.settings as { extras?: unknown }
  const normalizedSettings: Settings = {
    extras: typeof settings.extras === 'boolean' ? settings.extras : false
  }

  return {
    version: 1,
    lists: parsed.lists,
    tasks: parsed.tasks,
    areas: parsed.areas,
    plans: parsed.plans,
    settings: normalizedSettings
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
  const taskRows: string[][] = []
  
  const listsByName = new Map<string, string>()
  for (const list of live(data.lists)) {
    listsByName.set(list.id, list.name)
  }
  
  const plansByName = new Map<string, string>()
  for (const plan of live(data.plans)) {
    plansByName.set(plan.id, plan.name)
  }
  
  for (const task of live(data.tasks)) {
    const listName = listsByName.get(task.listId) || ''
    
    const steps = task.steps.map(step => 
      `${step.done ? '[x]' : '[ ]'} ${step.title}`
    ).join('; ')
    
    const focusPlanName = task.focusId ? plansByName.get(task.focusId) || '' : ''
    
    taskRows.push([
      task.title,
      listName,
      task.done ? 'yes' : 'no',
      task.due || '',
      task.important ? 'yes' : 'no',
      task.myDay || '',
      task.repeat === 'none' ? '' : task.repeat,
      task.notes,
      steps,
      task.priority,
      focusPlanName,
      task.createdAt,
      task.completedAt || ''
    ])
  }
  
  return toCsv(CSV_HEADER, taskRows)
}
