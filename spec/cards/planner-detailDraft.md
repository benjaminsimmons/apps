# planner detailDraft.ts

**File:** `src/planner/detailDraft.ts`
**Tests:** `tests/planner-detailDraft.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/tasks.ts`, `src/planner/estimates.ts`

## Purpose
The fields of the Task details panel as typed: how they start from a task, and how they become changes to save.

## Interface
```ts
export interface DetailDraft {
  title: string
  listId: string
  due: string
  remind: string
  repeat: Task['repeat']
  rule: RepeatRule
  notes: string
  doneWhen: string
  priority: Task['priority']
  focusId: string
  estimate: '' | 'H' | 'M' | 'L'
  tokens: string
  tokensActual: string
}
export interface DetailFieldsProps {
  draft: DetailDraft
  /** Changes some of the fields. */
  set: (part: Partial<DetailDraft>) => void
  /** True when the layout shows the field. */
  show: (field: LayoutField) => boolean
}
export function startDraft(task: Task): DetailDraft
export function draftChanges(draft: DetailDraft, extras: boolean): TaskChanges
```

## Rules
- **start**: each field starts from the task's value; null shows as `''`, tokens through `formatTokens`, and a missing repeat rule as `{ every: 1, unit: 'weeks', days: [] }`.
- **changes**: an empty date, Focus plan or size becomes null. `repeatRule` is there only when `repeat` is `'custom'`. `priority`, `focusId`, `estimate`, `tokenEstimate` and `tokensActual` are there only with `extras` true.
- **order**: the keys are always made in the same order, because the panel compares drafts as JSON.

## Out of scope
When to save, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { LayoutField, RepeatRule, Task } from './types.ts'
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
  priority: Task['priority']
  focusId: string
  estimate: '' | 'H' | 'M' | 'L'
  tokens: string
  tokensActual: string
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
    rule: task.repeatRule ?? { every: 1, unit: 'weeks', days: [] }, notes: task.notes, doneWhen: task.doneWhen ?? '',
    priority: task.priority, focusId: task.focusId ?? '', estimate: task.estimate ?? '',
    tokens: task.tokenEstimate !== undefined ? formatTokens(task.tokenEstimate) : '',
    tokensActual: task.tokensActual !== undefined ? formatTokens(task.tokensActual) : '',
  }
}

/** The fields as changes to save. The extra fields are included only with `extras` on. */
export function draftChanges(draft: DetailDraft, extras: boolean): TaskChanges {
  const c: TaskChanges = {
    title: draft.title, listId: draft.listId, due: draft.due === '' ? null : draft.due, remind: draft.remind === '' ? null : draft.remind,
    repeat: draft.repeat, notes: draft.notes, doneWhen: draft.doneWhen,
  }
  if (draft.repeat === 'custom') c.repeatRule = draft.rule
  if (extras) {
    c.priority = draft.priority
    c.focusId = draft.focusId === '' ? null : draft.focusId
    c.estimate = draft.estimate === '' ? null : draft.estimate
    c.tokenEstimate = draft.tokens
    c.tokensActual = draft.tokensActual
  }
  return c
}
```
