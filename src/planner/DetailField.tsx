import type { JSX } from 'react'
import type { CustomField, FocusPlan, LayoutField, PlannerList, Task } from './types.ts'
import type { DetailDraft } from './detailDraft.ts'
import { customKey, valueText } from './customFields.ts'
import { CustomFieldInput } from './CustomFieldInput.tsx'
import { DetailWhenFields } from './DetailWhenFields.tsx'
import { DetailNotesFields } from './DetailNotesFields.tsx'
import { DetailPlanFields } from './DetailPlanFields.tsx'
import { DetailCodeFields } from './DetailCodeFields.tsx'

export interface DetailFieldProps {
  field: LayoutField
  task: Task
  draft: DetailDraft
  set: (part: Partial<DetailDraft>) => void
  lists: PlannerList[]
  plans: FocusPlan[]
  customFields: CustomField[]
  onFullNotes: () => void
  /** The GitHub repository from Settings, for the Spec cards and Branch links. */
  repo?: string
}

/** One field of Task details, built-in or custom. Each group of built-in fields draws only the one asked for. */
export function DetailField({ field, task, draft, set, lists, plans, customFields, onFullNotes, repo }: DetailFieldProps): JSX.Element | null {
  const fields = { draft, set, show: (f: LayoutField) => f === field }
  switch (field) {
    case 'list': case 'due': case 'remind': case 'repeat': return <DetailWhenFields {...fields} lists={lists} />
    case 'notes': case 'doneWhen': case 'waiting': return <DetailNotesFields {...fields} onFull={onFullNotes} />
    case 'priority': case 'focus': case 'size': case 'tokens': return <DetailPlanFields {...fields} plans={plans} />
    case 'code': return <DetailCodeFields {...fields} repo={repo} />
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
