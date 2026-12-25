import type { ExerciseData } from './types.ts'
import type { DateString } from '../shared/dates.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'
import { addDays } from '../shared/dates.ts'

export function exerciseContext(data: ExerciseData, today: DateString): AskAiContext[] {
  // Get live plans (not deleted)
  const plans = data.plans.filter((plan) => !plan.deleted)
  
  // Get live exercises (not deleted)
  const exercises = data.exercises.filter((exercise) => !exercise.deleted)
  
  // Get logs from the last four weeks
  const fourWeeksAgo = addDays(today, -27)
  const logs = data.logs.filter((log) => log.date >= fourWeeksAgo && !log.deleted)
  
  // Build parts
  const parts: AskAiContext[] = [
    {
      label: 'My plans',
      text: plans.length > 0 ? JSON.stringify(plans) : '',
    },
    {
      label: 'My exercises',
      text: exercises.length > 0 ? JSON.stringify({ types: data.types, exercises }) : '',
    },
    {
      label: 'My logs from the last four weeks',
      text: logs.length > 0 ? JSON.stringify(logs) : '',
    },
  ]
  
  return parts
}
