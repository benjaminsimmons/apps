import type { DateString, FocusPlan, Task } from './types.ts'

/** A list's quick filter. Each part is 'all' when it does not narrow the list. */
export interface ListFilter {
  /** 'none' for tasks with no Focus plan, or a plan's id. */
  plan: string
  priority: 'all' | 'high' | 'medium' | 'low' | 'none'
  due: 'all' | 'none' | 'overdue' | 'today' | 'set'
}

export const NO_FILTER: ListFilter = { plan: 'all', priority: 'all', due: 'all' }
const PRIORITIES: string[] = ['all', 'high', 'medium', 'low', 'none']
const DUES: string[] = ['all', 'none', 'overdue', 'today', 'set']

export function isFiltered(f: ListFilter): boolean {
  return f.plan !== 'all' || f.priority !== 'all' || f.due !== 'all'
}

/** The tasks the filter lets through. A task whose plan no longer exists, or is finished, counts as having none. */
export function filterTasks(tasks: Task[], f: ListFilter, today: DateString, planIds: string[]): Task[] {
  return tasks.filter((t) => {
    const plan = t.focusId !== null && planIds.includes(t.focusId) ? t.focusId : null
    if (f.plan === 'none' ? plan !== null : f.plan !== 'all' && plan !== f.plan) return false
    if (f.priority !== 'all' && (t.priority === '' ? 'none' : t.priority) !== f.priority) return false
    switch (f.due) {
      case 'none': return t.due === null
      case 'overdue': return !t.done && t.due !== null && t.due < today
      case 'today': return t.due === today
      case 'set': return t.due !== null
      default: return true
    }
  })
}

/** What each filter can offer, other than All. */
export interface FilterChoices {
  /** The plans, in the order given, that a task has. */
  plans: FocusPlan[]
  /** True when a task has no plan, or one not among `plans` given. */
  noPlan: boolean
  priorities: Exclude<ListFilter['priority'], 'all'>[]
  dues: Exclude<ListFilter['due'], 'all'>[]
}

/** The choices that match at least one of the tasks, so a filter never offers what the list does not have; the choice already made is always kept. `plans` are the plans that can be chosen. */
export function filterChoices(tasks: Task[], plans: FocusPlan[], f: ListFilter, today: DateString): FilterChoices {
  const ids = plans.map((p) => p.id)
  const has = <K extends 'priority' | 'due'>(part: K, value: ListFilter[K]) =>
    f[part] === value || filterTasks(tasks, { ...NO_FILTER, [part]: value }, today, ids).length > 0
  return {
    plans: plans.filter((p) => p.id === f.plan || tasks.some((t) => t.focusId === p.id)),
    noPlan: f.plan === 'none' || tasks.some((t) => t.focusId === null || !ids.includes(t.focusId)),
    priorities: (['high', 'medium', 'low', 'none'] as const).filter((v) => has('priority', v)),
    dues: (['none', 'overdue', 'today', 'set'] as const).filter((v) => has('due', v)),
  }
}

/** Each list's filter, as kept in this browser; anything unreadable counts as no filter. */
export function readFilters(text: string | null): Record<string, ListFilter> {
  let raw: unknown
  try { raw = JSON.parse(text ?? '{}') } catch { return {} }
  const out: Record<string, ListFilter> = {}
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return out
  for (const [id, v] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof v !== 'object' || v === null) continue
    const r = v as Record<string, unknown>
    out[id] = {
      plan: typeof r.plan === 'string' ? r.plan : 'all',
      priority: PRIORITIES.includes(r.priority as string) ? (r.priority as ListFilter['priority']) : 'all',
      due: DUES.includes(r.due as string) ? (r.due as ListFilter['due']) : 'all',
    }
  }
  return out
}
