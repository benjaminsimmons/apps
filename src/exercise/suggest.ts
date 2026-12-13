import type { ExerciseData } from './types.ts'
import type { ExerciseInput } from './library.ts'
import { liveExercises, liveTypes } from './views.ts'
import { parseHowTo } from './howTo.ts'

export interface SuggestedExercise extends ExerciseInput {
  /** One sentence on why it suits what was asked for. */
  why: string
}

export const SUGGEST_NOTHING = 'Gemini did not suggest any new exercises. Try asking another way.'
export const SUGGEST_MAX = 5

export function suggestPrompt(text: string, data: ExerciseData): string {
  const types = liveTypes(data).map((t) => t.name + ' (counted in ' + t.measures.join(' and ') + ')')
  const exercises = liveExercises(data).map((e) => e.name)
  return [
    'Suggest exercises for an adult to do at home, with little or no equipment. Reply with only a JSON array, no other text.',
    'Give at most ' + SUGGEST_MAX + ' exercises, in this shape: [{"name": a short exercise name, "type": one of their exercise types below, "why": one sentence on why it suits what they asked for, "howTo": [3 to 5 short steps (how to start, how to move, how to finish), then one line starting "Tip: ", one starting "Avoid: ", one starting "Easier: " and one starting "Harder: "]}].',
    'Only suggest exercises that are safe for the person they describe. Where a doctor or physiotherapist should be asked first, say so in "why".',
    'Their exercise types: ' + types.join('; ') + '.',
    exercises.length > 0 ? 'They already have these exercises, so suggest different ones: ' + exercises.join(', ') + '.' : 'They have no exercises saved yet.',
    'What they asked for:',
    text.trim(),
  ].join('\n')
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function howToText(value: unknown): string {
  if (Array.isArray(value)) return parseHowTo(value.filter((line): line is string => typeof line === 'string').join('\n'))
  if (typeof value === 'string') return parseHowTo(value)
  return ''
}

/** The new exercises in the reply, or null when there are none. */
export function parseSuggestReply(reply: string, data: ExerciseData): SuggestedExercise[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  if (!Array.isArray(parsed)) return null
  const types = liveTypes(data)
  const taken = new Set(liveExercises(data).map((e) => e.name.toLowerCase()))
  const found: SuggestedExercise[] = []
  for (const entry of parsed as unknown[]) {
    if (found.length === SUGGEST_MAX) break
    if (!isObject(entry)) continue
    const name = typeof entry.name === 'string' ? entry.name.trim().slice(0, 100) : ''
    if (name === '' || taken.has(name.toLowerCase())) continue
    const typeName = typeof entry.type === 'string' ? entry.type.trim().toLowerCase() : ''
    const type = types.find((t) => t.name.toLowerCase() === typeName)
    if (type === undefined) continue
    const why = typeof entry.why === 'string' ? entry.why.trim().slice(0, 300) : ''
    taken.add(name.toLowerCase())
    found.push({ name, typeId: type.id, howTo: howToText(entry.howTo), why })
  }
  return found.length > 0 ? found : null
}
