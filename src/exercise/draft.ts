import { WEEKDAYS } from './types.ts'
import { liveExercises, measuresOf } from './views.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { ItemInput } from './planItems.ts'

export interface PlanDraft {
  name: string
  items: ItemInput[]
  /** How many of Gemini's items were left out because they did not fit. */
  skipped: number
}

export const DRAFT_NOTHING = 'Gemini did not give a plan that uses your exercises. Try again, or build the plan by hand.'
export const DRAFT_NAME = 'Plan from Gemini'

export function draftPrompt(text: string, data: ExerciseData, base: Plan | null): string {
  const lines: string[] = [
    'Help someone plan a week of exercise. Reply with only a JSON object, no other text.',
    'Use this shape: {"name": a short plan name, "items": [{"day": one of mon, tue, wed, thu, fri, sat, sun, "exercise": an exercise id from the list below, "sets": a whole number from 1 to 20, "target": {a measure the exercise counts: a number above 0}}]}.',
    'Use only these exercises. Each line is the id, the name, and what it counts:',
  ]
  
  for (const exercise of liveExercises(data)) {
    const measures = measuresOf(data, exercise.id)
    if (measures.length > 0) {
      lines.push(`${exercise.id}: ${exercise.name} (${measures.join(', ')})`)
    }
  }
  
  if (base !== null) {
    lines.push('The plan to change:')
    lines.push(JSON.stringify({ name: base.name, items: base.items.map((i) => ({ day: i.day, exercise: i.exerciseId, sets: i.sets, target: i.target })) }))
  }
  
  lines.push('What they asked for:')
  lines.push(text.trim())
  
  return lines.join('\n')
}

export function parseDraftReply(reply: string, data: ExerciseData): PlanDraft | null {
  // Find the first { and last } to extract JSON
  const start = reply.indexOf('{')
  const end = reply.lastIndexOf('}')
  if (start === -1 || end === -1 || start >= end) return null
  
  const jsonStr = reply.slice(start, end + 1)
  
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonStr)
  } catch {
    return null
  }
  
  if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return null
  
  const obj = parsed as Record<string, unknown>
  
  if (!('items' in obj) || !Array.isArray(obj.items)) return null
  
  const items: ItemInput[] = []
  let skipped = 0
  
  for (const entry of obj.items) {
    if (entry === null || typeof entry !== 'object') {
      skipped++
      continue
    }
    
    const dayEntry = entry.day
    if (typeof dayEntry !== 'string') {
      skipped++
      continue
    }
    
    const day = WEEKDAYS.find((d) => d === dayEntry)
    if (!day) {
      skipped++
      continue
    }
    
    const exercise = entry.exercise
    if (typeof exercise !== 'string') {
      skipped++
      continue
    }
    
    const measures = measuresOf(data, exercise)
    if (measures.length === 0) {
      skipped++
      continue
    }
    
    const sets = entry.sets
    if (typeof sets !== 'number' || !Number.isInteger(sets) || sets < 1 || sets > 20) {
      skipped++
      continue
    }
    
    const targetEntry = entry.target as Record<string, unknown>
    const target: Record<string, number> = {}
    
    if (targetEntry !== null && typeof targetEntry === 'object' && !Array.isArray(targetEntry)) {
      for (const measure of measures) {
        const value = targetEntry[measure]
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
          target[measure] = value
        }
      }
    }
    
    items.push({
      day,
      exerciseId: exercise,
      sets,
      target
    })
  }
  
  if (items.length === 0) return null
  
  let name = DRAFT_NAME
  if ('name' in obj && typeof obj.name === 'string' && obj.name.trim() !== '') {
    name = obj.name.trim().substring(0, 100)
  }
  
  return {
    name,
    items,
    skipped
  }
}
