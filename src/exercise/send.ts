import type { ExerciseData } from './types.ts'

export interface SendChoice {
  exerciseIds: string[]
  planIds: string[]
}

export function sendData(data: ExerciseData, choice: SendChoice): ExerciseData {
  const result: ExerciseData = {
    version: 1,
    types: [],
    exercises: [],
    plans: [],
    logs: [],
  }

  // Filter and process plans
  const sentPlanIds = new Set(choice.planIds)
  const livePlans = data.plans.filter(p => !p.deleted && sentPlanIds.has(p.id))
  
  // Process plans in order of data.plans
  for (const plan of data.plans) {
    if (livePlans.some(p => p.id === plan.id)) {
      result.plans.push({ ...plan, active: false })
    }
  }

  // Collect exercise IDs from sent plans
  const planExerciseIds = new Set<string>()
  for (const plan of livePlans) {
    for (const item of plan.items) {
      planExerciseIds.add(item.exerciseId)
    }
  }

  // Filter and process exercises
  const sentExerciseIds = new Set(choice.exerciseIds)
  const allSentExerciseIds = new Set([...sentExerciseIds, ...planExerciseIds])
  
  const liveExercises = data.exercises.filter(e => !e.deleted && allSentExerciseIds.has(e.id))
  
  // Process exercises in order of data.exercises
  for (const exercise of data.exercises) {
    if (liveExercises.some(e => e.id === exercise.id)) {
      result.exercises.push(exercise)
    }
  }

  // Collect type IDs from sent exercises
  const typeIds = new Set<string>()
  for (const exercise of liveExercises) {
    typeIds.add(exercise.typeId)
  }

  // Filter and process types
  const liveTypes = data.types.filter(t => !t.deleted && typeIds.has(t.id))
  
  // Process types in order of data.types
  for (const type of data.types) {
    if (liveTypes.some(t => t.id === type.id)) {
      result.types.push(type)
    }
  }

  return result
}

/** The file's name, such as `2 plans and 3 exercises from Ben.json`. */
export function sendName(sent: ExerciseData, from: string): string {
  const parts: string[] = []
  const plans = sent.plans.length
  const exercises = sent.exercises.length
  if (plans > 0) parts.push(plans === 1 ? '1 plan' : plans + ' plans')
  if (exercises > 0) parts.push(exercises === 1 ? '1 exercise' : exercises + ' exercises')
  const counts = parts.length === 0 ? 'Nothing' : parts.join(' and ')
  const name = from.trim()
  return counts + (name === '' ? '' : ' from ' + name) + '.json'
}
