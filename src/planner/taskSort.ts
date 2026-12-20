import type { DateString, FocusPlan, ListSort, PlannerData, PlannerList, Priority, Task } from './types.ts'
import { addDays, dayOfWeek } from '../shared/dates.ts'
import { formatDue } from './dates.ts'
import { activeTasks, searchTasks } from './views.ts'

/** The ways to sort a list, with their names; "My order" is none of them. */
export const LIST_SORTS: [ListSort, string][] = [
  ['due', 'Due date'], ['importance', 'Importance'], ['title', 'Title'], ['added', 'Date added'],
]

const PRIORITY: Record<Priority, number> = { high: 0, medium: 1, low: 2, '': 3 }
const importance = (t: Task) => (t.important ? 0 : 4) + PRIORITY[t.priority]
const text = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0)
const byDue = (a: Task, b: Task) => text(a.due ?? '9999', b.due ?? '9999')

/** A sorted copy; tasks that tie keep the order they came in, and no sort keeps them all as they came. */
export function sortTasks(tasks: Task[], sort: ListSort | null | undefined): Task[] {
  const copy = tasks.slice()
  if (sort === 'due') return copy.sort(byDue)
  if (sort === 'importance') return copy.sort((a, b) => importance(a) - importance(b))
  if (sort === 'title') return copy.sort((a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base', numeric: true }))
  if (sort === 'added') return copy.sort((a, b) => text(b.createdAt, a.createdAt))
  return copy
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
