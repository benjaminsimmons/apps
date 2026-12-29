import { BODYWEIGHT_EXERCISES } from './starter.ts'
import { IN_REPS, move, onDays, TIMED } from './templateParts.ts'
import type { Template } from './types.ts'

const SHARED = ['chair-squat', 'wall-push-up', 'calf-raise']

const EASY_WALK = move('easy-walk', 'Easy walk', TIMED, [
  'Put on comfortable shoes and choose a flat route you know.',
  'Walk at a pace where you can still talk in full sentences.',
  'Slow down for the last minute or two.',
  'Tip: Stand tall and let your arms swing.',
  'Avoid: Starting too fast and stopping early.',
  'Easier: Walk for five minutes, or split it into two short walks.',
  'Harder: Add a minute or two each week.',
], { links: [{ name: 'Walking for good health, Better Health Channel', url: 'https://www.betterhealth.vic.gov.au/health/healthyliving/walking-for-good-health' }] })

const SEATED_MARCH = move('seated-march', 'Seated march', IN_REPS, [
  'Sit upright on a sturdy chair, away from its back, and hold the sides of the seat.',
  'Lift one knee as far as is comfortable, then lower that foot with control.',
  'Do the same with the other leg. One rep is both legs.',
  'Tip: Keep your back tall as the knee comes up.',
  'Avoid: Leaning back to lift the leg higher.',
  'Easier: Lift only your heel.',
  'Harder: Pause for two seconds at the top.',
], { equipment: 'a sturdy chair', links: [{ name: 'Sitting exercises, NHS', url: 'https://www.nhs.uk/live-well/exercise/sitting-exercises/' }] })

export const GETTING_STARTED: Template = {
  id: 'getting-started',
  name: 'Getting started',
  whoFor: 'Anyone new to exercise, or coming back after a long break.',
  description: 'An easy walk and four simple exercises, three days a week. It needs only a sturdy chair and a wall. Do less if you need to, and add a little when it feels easy.',
  types: [IN_REPS, TIMED],
  exercises: [EASY_WALK, SEATED_MARCH, ...BODYWEIGHT_EXERCISES.filter((e) => SHARED.includes(e.id))],
  plan: {
    name: 'Getting started',
    items: onDays(['mon', 'wed', 'fri'], [
      { exerciseId: 'easy-walk', sets: 1, target: { seconds: 600 } },
      { exerciseId: 'seated-march', sets: 1, target: { reps: 5 } },
      { exerciseId: 'chair-squat', sets: 1, target: { reps: 5 } },
      { exerciseId: 'wall-push-up', sets: 1, target: { reps: 5 } },
      { exerciseId: 'calf-raise', sets: 1, target: { reps: 5 } },
    ]),
  },
}
