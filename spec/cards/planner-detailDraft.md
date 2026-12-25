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
- **custom**: `custom` starts `{}` and holds only the fields changed in the panel, as typed. `draftChanges` includes it only when it is not empty.
- **code-fields** ("Planner: link a task's spec cards and branch"): the draft has `specCards` and `branch`, starting as saved or `''`; `draftChanges` includes both only with `extras` on.
- **waiting** ("Show what Claude is waiting for me to review and approve"): the draft has `waiting` (`''` for nothing), started from the task; `draftChanges` always gives `waiting`, null for `''`.
- **task-layout** ("Work out how tasks layout can be stick eg does each task store its layout. Default is how list layout or option to show tasks layout."): the draft has `layoutId` (`''` for the list's layout), started from the task; `draftChanges` always gives `layoutId`, null for `''`.

## Out of scope
When to save, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  waiting: Waiting | ''
  priority: Task['priority']
=======
  waiting: Waiting | ''
  /** The task's own layout, '' for its list's layout. */
  layoutId: string
  priority: Task['priority']
>>>>>>> REPLACE
<<<<<<< SEARCH
    rule: task.repeatRule ?? { every: 1, unit: 'weeks', days: [] }, notes: task.notes, doneWhen: task.doneWhen ?? '', waiting: task.waiting ?? '',
=======
    rule: task.repeatRule ?? { every: 1, unit: 'weeks', days: [] }, notes: task.notes, doneWhen: task.doneWhen ?? '', waiting: task.waiting ?? '', layoutId: task.layoutId ?? '',
>>>>>>> REPLACE
<<<<<<< SEARCH
    repeat: draft.repeat, notes: draft.notes, doneWhen: draft.doneWhen, waiting: draft.waiting === '' ? null : draft.waiting,
  }
=======
    repeat: draft.repeat, notes: draft.notes, doneWhen: draft.doneWhen, waiting: draft.waiting === '' ? null : draft.waiting,
    layoutId: draft.layoutId === '' ? null : draft.layoutId,
  }
>>>>>>> REPLACE
```
