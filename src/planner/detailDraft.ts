import type { LayoutField, RepeatRule, Task, Waiting } from './types.ts'
import type { TaskChanges } from './tasks.ts'
import { formatTokens } from './estimates.ts'

/** The fields of the Task details panel as typed, before they are saved. Empty dates and choices are `''`. */
export interface DetailDraft {
  title: string
  listId: string
  due: string
  remind: string
  repeat: Task['repeat']
  rule: RepeatRule
  notes: string
  doneWhen: string
  /** What Claude is waiting for, '' for nothing. */
  waiting: Waiting | ''
  /** The task's own layout, '' for its list's layout. */
  layoutId: string
  priority: Task['priority']
  focusId: string
  estimate: '' | 'H' | 'M' | 'L'
  tokens: string
  tokensActual: string
  /** The spec card names, one per line, and the branch, as typed. */
  specCards: string
  branch: string
  /** Custom fields changed in the panel, as typed, by field id. A field not changed is left out, so its saved value stays. */
  custom: Record<string, string>
}

/** What every group of fields takes. */
export interface DetailFieldsProps {
  draft: DetailDraft
  /** Changes some of the fields. */
  set: (part: Partial<DetailDraft>) => void
  /** True when the layout shows the field. */
  show: (field: LayoutField) => boolean
}

export function startDraft(task: Task): DetailDraft {
  return {
    title: task.title, listId: task.listId, due: task.due ?? '', remind: task.remind ?? '', repeat: task.repeat,
    rule: task.repeatRule ?? { every: 1, unit: 'weeks', days: [] }, notes: task.notes, doneWhen: task.doneWhen ?? '', waiting: task.waiting ?? '', layoutId: task.layoutId ?? '',
    priority: task.priority, focusId: task.focusId ?? '', estimate: task.estimate ?? '',
    tokens: task.tokenEstimate !== undefined ? formatTokens(task.tokenEstimate) : '',
    tokensActual: task.tokensActual !== undefined ? formatTokens(task.tokensActual) : '',
    specCards: task.specCards ?? '', branch: task.branch ?? '',
    custom: {},
  }
}

/** The fields as changes to save. The extra fields are included only with `extras` on. */
export function draftChanges(draft: DetailDraft, extras: boolean): TaskChanges {
  const c: TaskChanges = {
    title: draft.title, listId: draft.listId, due: draft.due === '' ? null : draft.due, remind: draft.remind === '' ? null : draft.remind,
    repeat: draft.repeat, notes: draft.notes, doneWhen: draft.doneWhen, waiting: draft.waiting === '' ? null : draft.waiting,
    layoutId: draft.layoutId === '' ? null : draft.layoutId,
  }
  if (draft.repeat === 'custom') c.repeatRule = draft.rule
  if (extras) {
    c.priority = draft.priority
    c.focusId = draft.focusId === '' ? null : draft.focusId
    c.estimate = draft.estimate === '' ? null : draft.estimate
    c.tokenEstimate = draft.tokens
    c.tokensActual = draft.tokensActual
    c.specCards = draft.specCards
    c.branch = draft.branch
  }
  if (Object.keys(draft.custom).length > 0) c.custom = draft.custom
  return c
}
