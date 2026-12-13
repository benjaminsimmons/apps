import type { Rec } from '../shared/records.ts'
import type { ExerciseData, Template } from './types.ts'

export function applyTemplate(data: ExerciseData, template: Template, now: Date, planId: string): ExerciseData {
  const at = now.toISOString()
  
  function bring<T extends Rec>(list: T[], fresh: T[]): T[] {
    let out = list
    for (const record of fresh) {
      const found = out.find((r) => r.id === record.id)
      if (found === undefined) out = [...out, record]
      else if (found.deleted === true) out = out.map((r) => (r.id === record.id ? record : r))
    }
    return out
  }

  const types = bring(data.types, template.types.map((t) => ({ ...t, measures: [...t.measures], updatedAt: at })))
  const exercises = bring(data.exercises, template.exercises.map((e) => ({ ...e, updatedAt: at })))
  const items = template.plan.items.map((i) => ({ ...i, target: { ...i.target } }))
  return { ...data, types, exercises, plans: [...data.plans, { id: planId, name: template.plan.name, active: true, items, updatedAt: at }] }
}
