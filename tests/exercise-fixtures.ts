import type { Exercise, ExerciseData, ExerciseType, LogEntry, Plan } from '../src/exercise/types.ts'

/** Made-up sample data for the Exercise planner tests. 2027-01-04 is a Monday. */
export const NOW = new Date('2027-01-04T09:00:00.000Z')
export const STAMP = '2027-01-01T00:00:00.000Z'

export function sampleTypes(): ExerciseType[] {
  return [
    { id: 'reps', name: 'Strength', measures: ['reps'], updatedAt: STAMP },
    { id: 'hold', name: 'Hold', measures: ['seconds'], updatedAt: STAMP },
    { id: 'weights', name: 'Weights', measures: ['reps', 'kilograms'], updatedAt: STAMP },
    { id: 'walk', name: 'Walk', measures: ['kilometres', 'seconds'], updatedAt: STAMP },
  ]
}

export function sampleExercise(id: string, name: string, typeId: string, over: Partial<Exercise> = {}): Exercise {
  return { id, name, typeId, howTo: '', updatedAt: STAMP, ...over }
}

export function sampleExercises(): Exercise[] {
  return [
    sampleExercise('squat', 'Chair squat', 'reps', { howTo: 'Sit down slowly.\nStand up again.' }),
    sampleExercise('pushup', 'Wall push-up', 'reps'),
    sampleExercise('plank', 'Plank on the knees', 'hold'),
    sampleExercise('curl', 'Dumbbell curl', 'weights'),
    sampleExercise('walk', 'Brisk walk', 'walk'),
  ]
}

export function samplePlan(over: Partial<Plan> = {}): Plan {
  return {
    id: 'plan1', name: 'Gentle start', active: true, updatedAt: STAMP,
    items: [
      { id: 'i1', day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } },
      { id: 'i2', day: 'mon', exerciseId: 'plank', sets: 2, target: { seconds: 20 } },
      { id: 'i3', day: 'wed', exerciseId: 'pushup', sets: 2, target: { reps: 8 } },
      { id: 'i4', day: 'fri', exerciseId: 'squat', sets: 3, target: {} },
    ],
    ...over,
  }
}

export function walkingPlan(over: Partial<Plan> = {}): Plan {
  return {
    id: 'plan2', name: 'Walking', active: false, updatedAt: STAMP,
    items: [{ id: 'w1', day: 'mon', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } }],
    ...over,
  }
}

export function sampleLogs(): LogEntry[] {
  return [
    { id: 'l1', date: '2026-12-28', exerciseId: 'squat', sets: [{ reps: 8 }, { reps: 8 }], updatedAt: STAMP },
    { id: 'l2', date: '2027-01-01', exerciseId: 'squat', sets: [{ reps: 10 }, { reps: 9 }], updatedAt: STAMP },
    { id: 'l3', date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 12 }], updatedAt: STAMP },
    { id: 'l4', date: '2027-01-04', exerciseId: 'plank', sets: [{ seconds: 20 }, { seconds: 25 }], updatedAt: STAMP },
  ]
}

export function sampleData(): ExerciseData {
  return { version: 1, types: sampleTypes(), exercises: sampleExercises(), plans: [samplePlan(), walkingPlan()], logs: sampleLogs() }
}
