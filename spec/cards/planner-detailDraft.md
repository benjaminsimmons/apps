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

## Out of scope
When to save, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  tokensActual: string
}
=======
  tokensActual: string
  /** Custom fields changed in the panel, as typed, by field id. A field not changed is left out, so its saved value stays. */
  custom: Record<string, string>
}
>>>>>>> REPLACE
<<<<<<< SEARCH
    tokensActual: task.tokensActual !== undefined ? formatTokens(task.tokensActual) : '',
  }
=======
    tokensActual: task.tokensActual !== undefined ? formatTokens(task.tokensActual) : '',
    custom: {},
  }
>>>>>>> REPLACE
<<<<<<< SEARCH
  }
  return c
=======
  }
  if (Object.keys(draft.custom).length > 0) c.custom = draft.custom
  return c
>>>>>>> REPLACE
```
