# planner DetailField.tsx

**File:** `src/planner/DetailField.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/detailDraft.ts`, `src/planner/customFields.ts`, `src/planner/CustomFieldInput.tsx`, `src/planner/DetailWhenFields.tsx`, `src/planner/DetailNotesFields.tsx`, `src/planner/DetailPlanFields.tsx`

## Purpose
One field of Task details, so the panel can show fields in any order. Tested through `DetailPanel`.

## Interface
```ts
export function DetailField(props: DetailFieldProps): JSX.Element | null
```

## Rules
- **built-in**: drawn by its group (`DetailWhenFields`, `DetailNotesFields` or `DetailPlanFields`) with `show` true for that field only.
- **custom**: a `custom:` field is a `CustomFieldInput`. Putting it back to its saved text takes it out of the draft.
- **unknown**: a field that is deleted, or that this version does not know, shows nothing.

## Out of scope
The order, and the steps.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { CustomField, FocusPlan, LayoutField, PlannerList, Task } from './types.ts'
import type { DetailDraft } from './detailDraft.ts'
import { customKey, valueText } from './customFields.ts'
import { CustomFieldInput } from './CustomFieldInput.tsx'
import { DetailWhenFields } from './DetailWhenFields.tsx'
import { DetailNotesFields } from './DetailNotesFields.tsx'
import { DetailPlanFields } from './DetailPlanFields.tsx'

export interface DetailFieldProps {
  field: LayoutField
  task: Task
  draft: DetailDraft
  set: (part: Partial<DetailDraft>) => void
  lists: PlannerList[]
  plans: FocusPlan[]
  customFields: CustomField[]
  onFullNotes: () => void
}

/** One field of Task details, built-in or custom. Each group of built-in fields draws only the one asked for. */
export function DetailField({ field, task, draft, set, lists, plans, customFields, onFullNotes }: DetailFieldProps): JSX.Element | null {
  const fields = { draft, set, show: (f: LayoutField) => f === field }
  switch (field) {
    case 'list': case 'due': case 'remind': case 'repeat': return <DetailWhenFields {...fields} lists={lists} />
    case 'notes': case 'doneWhen': return <DetailNotesFields {...fields} onFull={onFullNotes} />
    case 'priority': case 'focus': case 'size': case 'tokens': return <DetailPlanFields {...fields} plans={plans} />
  }
  const custom = customFields.find((f) => customKey(f.id) === field)
  if (custom === undefined) return null
  const saved = task.custom?.[custom.id]
  const onChange = (text: string) => {
    const values = { ...draft.custom, [custom.id]: text }
    // Back to what is saved counts as not changed.
    if (text === valueText(custom, saved)) delete values[custom.id]
    set({ custom: values })
  }
  return <CustomFieldInput field={custom} saved={saved} typed={draft.custom[custom.id]} onChange={onChange} />
}
```
