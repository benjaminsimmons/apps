import type { CustomField, DateString, FocusPlan, ListSort, PlannerData, PlannerList, Priority, Task } from './types.ts'
import { addDays, dayOfWeek } from '../shared/dates.ts'
import { formatDue } from './dates.ts'
import { activeTasks, searchTasks } from './views.ts'

/** The ways to sort any list, with their names; "My order" is none of them. */
export const LIST_SORTS: [ListSort, string][] = [
  ['due', 'Due date'], ['importance', 'Importance'], ['title', 'Title'], ['added', 'Date added'],
]

/** The custom field types a list can be sorted by. */
const SORTABLE: CustomField['type'][] = ['text', 'number', 'date', 'choice', 'check']

/** The Sort by choices: the four above, Priority and Focus plan with the planning extras, then each custom field that can be sorted, in the order given. */
export function listSorts(fields: CustomField[], extras: boolean): [ListSort, string][] {
  const planning: [ListSort, string][] = extras ? [['priority', 'Priority'], ['focus', 'Focus plan']] : []
  const custom = fields.filter((f) => SORTABLE.includes(f.type)).map((f): [ListSort, string] => [`custom:${f.id}`, f.name])
  return [...LIST_SORTS, ...planning, ...custom]
}

export interface SortOptions {
  /** True to run the sort the other way; tasks with no value stay last. */
  reverse?: boolean
  /** The custom fields a `custom:` sort can use. */
  fields?: CustomField[]
  /** The Focus plans, which sort by start date and then name; deleted ones count as no plan. */
  plans?: FocusPlan[]
}

type Key = number | string | null
type KeyOf = (t: Task) => Key

const PRIORITY: Record<Priority, number> = { high: 0, medium: 1, low: 2, '': 3 }
const importance = (t: Task) => (t.important ? 0 : 4) + PRIORITY[t.priority]
const words = (a: string, b: string) => a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true })

function fieldKey(field: CustomField): KeyOf {
  return (t) => {
    const v = t.custom?.[field.id]
    if (v === undefined || v === '' || v === false) return null
    if (field.type === 'number') return typeof v === 'number' ? v : null
    if (field.type === 'check') return v === true ? 0 : null
    if (field.type === 'choice') {
      const at = (field.options ?? []).indexOf(String(v))
      return at === -1 ? (field.options ?? []).length : at
    }
    return String(v)
  }
}

function focusKey(plans: FocusPlan[]): KeyOf {
  const order = plans.filter((p) => p.deleted !== true)
    .sort((a, b) => (a.start < b.start ? -1 : a.start > b.start ? 1 : words(a.name, b.name))).map((p) => p.id)
  return (t) => {
    const at = t.focusId === null ? -1 : order.indexOf(t.focusId)
    return at === -1 ? null : at
  }
}

/** How to read a task's value for a sort, and whether text compares as words; null when the sort cannot be used. */
function keyFor(sort: ListSort, options: SortOptions): { key: KeyOf; asWords: boolean; newestFirst?: boolean } | null {
  if (sort === 'due') return { key: (t) => t.due, asWords: false }
  if (sort === 'importance') return { key: importance, asWords: false }
  if (sort === 'title') return { key: (t) => t.title, asWords: true }
  if (sort === 'added') return { key: (t) => t.createdAt, asWords: false, newestFirst: true }
  if (sort === 'priority') return { key: (t) => (t.priority === '' ? null : PRIORITY[t.priority]), asWords: false }
  if (sort === 'focus') return { key: focusKey(options.plans ?? []), asWords: false }
  const field = (options.fields ?? []).find((f) => `custom:${f.id}` === sort)
  if (field === undefined || !SORTABLE.includes(field.type)) return null
  return { key: fieldKey(field), asWords: field.type === 'text' }
}

/** A sorted copy. Tasks with no value for the sort come last, also when reversed; ties, and no sort, keep the order given. */
export function sortTasks(tasks: Task[], sort: ListSort | null | undefined, options: SortOptions = {}): Task[] {
  const copy = tasks.slice()
  const how = sort ? keyFor(sort, options) : null
  if (how === null) return copy
  const way = (how.newestFirst === true ? -1 : 1) * (options.reverse === true ? -1 : 1)
  const keys = new Map(copy.map((t) => [t, how.key(t)]))
  return copy.sort((a, b) => {
    const x = keys.get(a) ?? null
    const y = keys.get(b) ?? null
    if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1
    if (typeof x === 'number' && typeof y === 'number') return (x - y) * way
    const [p, q] = [String(x), String(y)]
    return (how.asWords ? words(p, q) : p < q ? -1 : p > q ? 1 : 0) * way
  })
}

export type PlannedShow = 'all' | 'overdue' | 'today' | 'tomorrow' | 'week' | 'later'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const shortDate = (date: DateString) => formatDue(date, '0001-01-01').split(' ').slice(0, 2)

/** The choices of the Planned page's Show box, with today's weekday and this week's dates in their names. */
export function plannedShows(today: DateString): [PlannedShow, string][] {
  const [from, fromMonth] = shortDate(today)
  const [to, toMonth] = shortDate(addDays(today, 6))
  const week = fromMonth === toMonth ? `${from}-${to} ${toMonth}` : `${from} ${fromMonth} - ${to} ${toMonth}`
  return [
    ['all', 'All planned'], ['overdue', 'Overdue'], ['today', `Today (${DAYS[dayOfWeek(today)]})`],
    ['tomorrow', `Tomorrow (${DAYS[dayOfWeek(addDays(today, 1))]})`], ['week', `This week (${week})`], ['later', 'Later'],
  ]
}

/** The tasks a Show choice leaves. This week is today and the next six days; Later is everything after that. */
export function showPlanned(tasks: Task[], show: PlannedShow, today: DateString): Task[] {
  const last = addDays(today, 6)
  return tasks.filter(({ due }) => {
    if (due === null) return false
    if (show === 'overdue') return due < today
    if (show === 'today') return due === today
    if (show === 'tomorrow') return due === addDays(today, 1)
    if (show === 'week') return due >= today && due <= last
    if (show === 'later') return due > last
    return true
  })
}

export type GroupBy = 'none' | 'list' | 'plan'

export interface TaskGroup {
  id: string
  name: string
  tasks: Task[]
}

/** The tasks under a heading for each list or Focus plan, in the order given; empty groups are left out. */
export function groupTasks(tasks: Task[], by: 'list' | 'plan', lists: PlannerList[], plans: FocusPlan[]): TaskGroup[] {
  const heads = by === 'list' ? lists : plans.filter((p) => !p.deleted && !p.finished)
  const groups = heads.map((h) => ({ id: h.id, name: h.name, tasks: tasks.filter((t) => (by === 'list' ? t.listId : t.focusId) === h.id) }))
  const placed = new Set(groups.flatMap((g) => g.tasks))
  const rest = tasks.filter((t) => !placed.has(t))
  return [...groups, { id: 'none', name: by === 'list' ? 'No list' : 'No Focus plan', tasks: rest }].filter((g) => g.tasks.length > 0)
}

export type PickShow = 'all' | 'starred' | 'high' | 'overdue' | 'week' | 'undated'

/** The open tasks that could join My Day: not due today, matching the search text and the Show choice, most important first. */
export function pickTasks(data: PlannerData, search: string, show: PickShow, today: DateString): Task[] {
  const found = search.trim() === '' ? activeTasks(data) : searchTasks(data, search)
  const last = addDays(today, 7)
  return sortTasks(found.filter((t) => {
    if (t.done || t.due === today) return false
    if (show === 'starred') return t.important
    if (show === 'high') return t.priority === 'high'
    if (show === 'overdue') return t.due !== null && t.due < today
    if (show === 'week') return t.due !== null && t.due > today && t.due <= last
    if (show === 'undated') return t.due === null
    return true
  }), 'importance')
}
