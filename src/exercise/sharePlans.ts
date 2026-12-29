/** What of Exercise planner can be ticked to share: each workout plan, with its exercises and their types. The workout log
 * and saved pages are ticked apart, as they are the person's own. */
import { live } from '../shared/records.ts'
import type { SavedPage } from '../shared/savedPages.ts'
import type { Shareable } from '../shared/shareParts.ts'
import type { Exercise, ExerciseData, ExerciseType, LogEntry, Plan } from './types.ts'

const LOG = 'log'
const PAGES = 'pages'

/** The plans an exercise is in, and the log when it has been logged, so what goes always has its exercise. */
function exerciseKeys(id: string, data: ExerciseData): string[] {
  return [...data.plans.filter((p) => p.items.some((i) => i.exerciseId === id)).map((p) => p.id), ...(data.logs.some((l) => l.exerciseId === id) ? [LOG] : [])]
}

export const SHARE_PLANS: Shareable<ExerciseData> = {
  items: (data) => live(data.plans).map((p) => ({ key: p.id, label: p.name })),
  extras: [{ key: LOG, label: 'Your workout log' }, { key: PAGES, label: 'Saved pages' }],
  // Which plans are in use, and the words a plan was asked for in, are each person's own.
  own: { plans: ['active', 'prompt'], exercises: ['notes'] },
  fresh: { plans: { active: false } },
  // A plan needs its exercises, and they need their types.
  together: ['plans', 'exercises', 'types'],
  keysOf: (collection, record, data) => {
    if (collection === 'plans') return [record.id]
    if (collection === 'logs') return [LOG]
    if (collection === 'pages') return [PAGES]
    if (collection === 'exercises') return exerciseKeys(record.id, data)
    return [...new Set(data.exercises.filter((e) => e.typeId === record.id).flatMap((e) => exerciseKeys(e.id, data)))]
  },
  words: {
    plans: { one: 'workout plan', fields: { name: 'Name', goal: 'Goal', start: 'Starts', items: 'Exercises in the plan' } },
    exercises: { one: 'exercise', fields: { name: 'Name', howTo: 'How to do it', equipment: 'Equipment', muscles: 'Muscles', links: 'Links' } },
    types: { one: 'exercise type', fields: { name: 'Name', measures: 'What it counts' } },
    logs: { one: 'workout', fields: { date: 'Date', sets: 'Sets', effort: 'Effort', notes: 'Notes' } },
    pages: { one: 'saved page', fields: { name: 'Name' } },
  },
  toRecords: (d) => ({ types: d.types, exercises: d.exercises, plans: d.plans, logs: d.logs, pages: d.pages ?? [] }),
  withRecords: (d, r) => ({
    ...d, types: r.types as ExerciseType[], exercises: r.exercises as Exercise[], plans: r.plans as Plan[], logs: r.logs as LogEntry[],
    ...(d.pages === undefined && r.pages.length === 0 ? {} : { pages: r.pages as SavedPage[] }),
  }),
}
