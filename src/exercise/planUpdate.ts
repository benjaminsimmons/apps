import { buildPrompt } from '../shared/aiPrompt.ts'
import { exerciseContext } from './aiContext.ts'
import { parseDraftReply } from './draft.ts'
import type { ExerciseData, Plan } from './types.ts'
import type { ItemInput } from './planItems.ts'
import type { DateString } from '../shared/dates.ts'

export interface ReadyRequest {
  /** The button text. */
  label: string
  /** What the button adds to the request box. */
  text: string
}

export const READY_REQUESTS: ReadyRequest[] = [
  { label: 'Recovery week', text: 'Make this a recovery week: ease the sets and targets off by about 30%, keeping the same exercises on the same days.' },
  { label: 'Swap around an injury or missing equipment', text: 'Swap any exercise that would load the injury, or needs the equipment, that I name here for one of my exercises that does a similar job, and keep the rest the same:' },
  { label: 'Fit each session into 30 minutes', text: "Fit each day's session into 30 minutes, rests between sets included, by cutting sets or exercises and keeping the most useful ones." },
  { label: 'Next week from my logs', text: 'Plan next week from my logs: raise a target a little where I did every set, keep it where I only just managed, and lower it where I missed sets.' },
  { label: 'Add a warm-up and cool-down', text: 'Add a short, gentle warm-up at the start and a cool-down at the end of each day, using my exercises.' },
]

/** The label of the prompt part that holds the plan. */
export const PLAN_PART = 'The plan to change'

/** Added after what the person asked, so the answer holds the whole plan. */
export const UPDATE_ASK = 'Give back the whole plan from "The plan to change" as one record in "plans", with its id, and every exercise it should have on every day. Use only exercises from "My exercises".'

export const UPDATE_NOTHING = "The answer did not hold a plan that uses your exercises. Paste the AI's whole answer, or ask again."

export interface PlanAnswer {
  /** The answer's items that fit, checked. */
  items: ItemInput[]
  /** How many of the answer's items were left out because they did not fit. */
  skipped: number
}

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function addRequest(current: string, text: string): string {
  if (current.trim() === '') return text
  return current.trimEnd() + '\n' + text
}

export function updatePrompt(data: ExerciseData, plan: Plan, request: string, schemaUrl: string, today: DateString): string {
  const asked = request.trim()
  return buildPrompt({
    appName: 'Exercise planner',
    task: 'change-data',
    request: asked === '' ? UPDATE_ASK : asked + '\n' + UPDATE_ASK,
    schemaUrl,
    context: [
      { label: PLAN_PART, text: JSON.stringify(plan) },
      ...exerciseContext(data, today).filter((part) => part.label !== 'My plans'),
    ],
  })
}

function chosenPlan(found: Record<string, unknown>, plan: Plan): unknown {
  if (!Array.isArray(found.plans)) return found
  const plans: unknown[] = found.plans
  const same = plans.find((entry) => isObject(entry) && entry.id === plan.id)
  if (same !== undefined) return same
  return plans.length === 1 ? plans[0] : null
}

export function readUpdate(reply: string, data: ExerciseData, plan: Plan): PlanAnswer | null {
  const start = reply.indexOf('{')
  const end = reply.lastIndexOf('}')
  if (start === -1 || end === -1 || end < start) return null
  let found: unknown
  try {
    found = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  if (!isObject(found)) return null
  const chosen = chosenPlan(found, plan)
  if (!isObject(chosen) || !Array.isArray(chosen.items)) return null
  const list = chosen.items.map((entry: unknown) =>
    isObject(entry)
      ? { day: entry.day, exercise: entry.exercise ?? entry.exerciseId, sets: entry.sets, target: entry.target }
      : entry,
  )
  const draft = parseDraftReply(JSON.stringify({ items: list }), data)
  if (draft === null) return null
  return { items: draft.items, skipped: draft.skipped }
}
