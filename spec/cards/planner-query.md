# planner query.ts

**File:** `src/planner/query.ts`
**Tests:** `tests/planner-query.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`, `src/planner/customFields.ts`, `src/planner/layouts.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/transfer.ts`, `src/shared/records.ts`

## Purpose
Advanced search: the fields a condition can test, what is wrong with a condition, which tasks a search finds, saved searches, and the grid's columns and cells.

## Rules
- **fields**: Planner's own fields, then each live custom field, each with its kind and, for a drop-down, its options.
- **match**: a task matches when it matches every condition of any group; Done applies to the whole search; a condition with a problem matches nothing.
- **saved**: each saved search is a record with its own change time; a name must be unique.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Condition, LayoutField, PlannerData, SavedSearch, Task } from './types.ts'
import { live } from '../shared/records.ts'
import { activeTasks, liveLists } from './views.ts'
import { customKey, liveFields, valueText } from './customFields.ts'
import { layoutFields, layouts, shownFields } from './layouts.ts'
import { checkName, PlannerError } from './lists.ts'
import { isValidDate, repeatText } from './dates.ts'

export type SearchKind = 'text' | 'number' | 'date' | 'choice' | 'check'
export interface SearchOption { value: string; label: string }
/** A field a condition can test, with how it is tested and, for a drop-down, what it can hold. */
export interface SearchField { key: string; label: string; kind: SearchKind; options?: SearchOption[] }

const MAX_GROUPS = 20
const MAX_CONDITIONS = 30
const MAX_TEXT = 500
const PRIORITIES: SearchOption[] = [{ value: 'high', label: 'High' }, { value: 'medium', label: 'Medium' }, { value: 'low', label: 'Low' }, { value: '', label: 'None' }]

/** Every field a search can use: Planner's own, then each live custom field. */
export function searchFields(data: PlannerData): SearchField[] {
  const named = (records: { id: string; name: string }[]) => records.map((r) => ({ value: r.id, label: r.name }))
  return [
    { key: 'title', label: 'Title', kind: 'text' },
    { key: 'notes', label: 'Notes', kind: 'text' },
    { key: 'doneWhen', label: 'Done when', kind: 'text' },
    { key: 'steps', label: 'Steps', kind: 'text' },
    { key: 'list', label: 'List', kind: 'choice', options: named(liveLists(data)) },
    { key: 'area', label: 'Area', kind: 'choice', options: named(live(data.areas)) },
    { key: 'focus', label: 'Focus plan', kind: 'choice', options: named(live(data.plans)) },
    { key: 'priority', label: 'Priority', kind: 'choice', options: PRIORITIES },
    { key: 'due', label: 'Due date', kind: 'date' },
    { key: 'completed', label: 'Completed', kind: 'date' },
    { key: 'important', label: 'Starred', kind: 'check' },
    ...liveFields(data).map((f): SearchField => ({
      key: customKey(f.id), label: f.name, kind: f.type === 'choice' ? 'choice' : f.type,
      ...(f.type === 'choice' && { options: (f.options ?? []).map((o) => ({ value: o, label: o })) }),
    })),
  ]
}

const blank = (s: string | undefined) => (s ?? '').trim() === ''
const number = (s: string) => { const n = Number(s.trim().replaceAll(',', '')); return Number.isFinite(n) ? n : null }

/** What is wrong with a condition, in words for the person, or null when it can be used. */
export function conditionProblem(data: PlannerData, c: Condition, fields = searchFields(data)): string | null {
  const field = fields.find((f) => f.key === c.field)
  if (field === undefined) return c.field.startsWith('custom:') ? 'This field has been deleted.' : 'Planner does not know this field.'
  const ends = [c.from, c.to].filter((e): e is string => !blank(e)).map((e) => e.trim())
  switch (field.kind) {
    case 'date':
      if (ends.some((e) => !isValidDate(e))) return 'Choose a real date.'
      return ends.length === 2 && ends[0] > ends[1] ? 'The end date is before the start.' : null
    case 'number': {
      const n = ends.map(number)
      if (n.some((x) => x === null)) return 'Write a number.'
      return n.length === 2 && (n[0] as number) > (n[1] as number) ? 'The end is below the start.' : null
    }
    case 'choice': return (c.values ?? []).length === 0 ? 'Choose at least one.' : null
    case 'check': return typeof c.yes === 'boolean' ? null : 'Choose yes or no.'
    default: return (c.text ?? '').length > MAX_TEXT ? 'Use at most 500 characters.' : null
  }
}

/** The task's value for a search field: text, a number, a day, the values a drop-down holds, or yes or no. */
function valueOf(data: PlannerData, task: Task, key: string): string | number | boolean | string[] | null {
  switch (key) {
    case 'title': return task.title
    case 'notes': return task.notes
    case 'doneWhen': return task.doneWhen ?? ''
    case 'steps': return task.steps.map((s) => s.title).join('\n')
    case 'list': return [task.listId]
    case 'area': return [data.lists.find((l) => l.id === task.listId)?.areaId ?? '']
    case 'focus': return [task.focusId ?? '']
    case 'priority': return [task.priority]
    case 'due': return task.due
    case 'completed': return task.completedAt?.slice(0, 10) ?? null
    case 'important': return task.important
  }
  const value = task.custom?.[key.slice('custom:'.length)]
  return value === undefined ? null : value
}

function matches(data: PlannerData, task: Task, c: Condition, fields: SearchField[]): boolean {
  if (conditionProblem(data, c, fields) !== null) return false
  const kind = fields.find((f) => f.key === c.field)?.kind
  const v = valueOf(data, task, c.field)
  const from = blank(c.from) ? null : (c.from as string).trim()
  const to = blank(c.to) ? null : (c.to as string).trim()
  switch (kind) {
    case 'date':
      if (from === null && to === null) return true
      return typeof v === 'string' && (from === null || v >= from) && (to === null || v <= to)
    case 'number':
      if (from === null && to === null) return true
      return typeof v === 'number' && (from === null || v >= (number(from) as number)) && (to === null || v <= (number(to) as number))
    case 'choice': {
      const held = Array.isArray(v) ? v : v === null ? [] : [String(v)]
      return held.some((x) => (c.values ?? []).includes(x))
    }
    case 'check': return (v === true) === c.yes
    default: return String(v ?? '').toLowerCase().includes((c.text ?? '').trim().toLowerCase())
  }
}

/** The tasks a search finds, in Planner's usual order: open, done or both, matching every condition of any group. */
export function runSearch(data: PlannerData, search: Pick<SavedSearch, 'done' | 'groups'>): Task[] {
  const fields = searchFields(data)
  const groups = search.groups.filter((g) => g.length > 0)
  return activeTasks(data).filter((t) => (search.done === 'all' || t.done === (search.done === 'done'))
    && (groups.length === 0 || groups.some((g) => g.every((c) => matches(data, t, c, fields)))))
}

export function liveSearches(data: PlannerData): SavedSearch[] {
  return live(data.searches ?? [])
}

export type SearchChanges = Partial<Pick<SavedSearch, 'name' | 'done' | 'groups' | 'show' | 'layoutId'>>

function checked(data: PlannerData, id: string, changes: SearchChanges): SearchChanges {
  const next = { ...changes }
  if (next.name !== undefined) next.name = checkName(next.name, 'search', liveSearches(data).filter((s) => s.id !== id).map((s) => s.name))
  if (next.groups !== undefined) {
    // Refused rather than cut short, so what is saved is always what was run.
    if (next.groups.length > MAX_GROUPS) throw new PlannerError('A search can have at most 20 groups.')
    if (next.groups.some((g) => g.length > MAX_CONDITIONS)) throw new PlannerError('A group can have at most 30 conditions.')
    next.groups = next.groups.map((g) => g.map((c) => ({ ...c })))
  }
  return next
}

/** Saves a new search. Its name must not be blank or the name of another saved search. */
export function addSearch(data: PlannerData, search: Pick<SavedSearch, 'name' | 'done' | 'groups'> & SearchChanges, id: string, now: Date): PlannerData {
  const saved = { ...search, ...checked(data, id, search), id, updatedAt: now.toISOString() } as SavedSearch
  return { ...data, searches: [...(data.searches ?? []), saved] }
}

export function editSearch(data: PlannerData, id: string, changes: SearchChanges, now: Date): PlannerData {
  if (!liveSearches(data).some((s) => s.id === id)) return data
  const next = checked(data, id, changes)
  return { ...data, searches: data.searches?.map((s) => (s.id === id ? { ...s, ...next, updatedAt: now.toISOString() } : s)) }
}

/** Hides the search, with a change time, so other devices hide it too. */
export function deleteSearch(data: PlannerData, id: string, now: Date): PlannerData {
  if (!liveSearches(data).some((s) => s.id === id)) return data
  return { ...data, searches: data.searches?.map((s) => (s.id === id ? { ...s, deleted: true, updatedAt: now.toISOString() } : s)) }
}

/** The grid's columns after Title: the fields of the layout chosen, or of every field, without Steps and, with the extras off, without the planning fields. */
export function gridColumns(data: PlannerData, layoutId: string | null | undefined): { field: LayoutField; label: string }[] {
  const fields = liveFields(data)
  const all = layoutFields(fields).filter((f) => data.settings.extras || !f.extras)
  const layout = layouts(data).find((l) => l.id === layoutId) ?? null
  return shownFields(layout, fields).filter((f) => f !== 'steps').flatMap((f) => all.filter((a) => a.field === f))
}

/** What a grid cell shows for a task's field. */
export function cellText(data: PlannerData, task: Task, field: LayoutField): string {
  const name = (records: { id: string; name: string }[], id: string | null | undefined) => records.find((r) => r.id === id)?.name ?? ''
  switch (field) {
    case 'list': return name(data.lists, task.listId)
    case 'due': return task.due ?? ''
    case 'remind': return task.remind ?? ''
    case 'repeat': return task.repeat === 'none' ? '' : task.repeat === 'custom' && task.repeatRule ? repeatText(task.repeatRule) : task.repeat
    case 'notes': return task.notes
    case 'doneWhen': return task.doneWhen ?? ''
    case 'priority': return task.priority
    case 'focus': return name(data.plans, task.focusId)
    case 'size': return task.estimate ?? ''
    case 'tokens': return task.tokenEstimate === undefined ? '' : String(task.tokenEstimate)
    case 'steps': return task.steps.length === 0 ? '' : task.steps.filter((s) => s.done).length + ' of ' + task.steps.length
  }
  const custom = liveFields(data).find((f) => customKey(f.id) === field)
  return custom === undefined ? '' : valueText(custom, task.custom?.[custom.id])
}
```
