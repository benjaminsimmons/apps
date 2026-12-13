# exercise starter.ts

**File:** `src/exercise/starter.ts`
**Tests:** `tests/exercise-starter.test.ts`
**Depends on:** `src/exercise/types.ts`

## Purpose
The ready-made plan the Exercise planner ships with: "Bodyweight strength, over 50", seven gentle exercises with
how-to text, three days a week. It is data, not code: a user copies it and changes the copy.

## Interface
```ts
import type { Template } from './types.ts'

/** The `updatedAt` of every record in the templates. Copies are stamped with the time they are made. */
export const STARTER_STAMP = '2026-12-01T00:00:00.000Z'

export const BODYWEIGHT_OVER_50: Template

/** Every template, in the order the Templates page lists them. */
export const TEMPLATES: Template[]
```

## Rules
- **imports**: the file's only import is `import type { Amounts, Exercise, PlanItem, Template, Weekday } from './types.ts'`.
- **template**: `BODYWEIGHT_OVER_50` has id `bodyweight-over-50`, name `Bodyweight strength, over 50` and description `Seven gentle exercises using your own body weight, a wall, a sturdy chair and a step, three days a week. Start with one set of each if that is enough.`
- **types**: its `types` are exactly two: `{ id: 'starter-reps', name: 'Counted in reps', measures: ['reps'] }` and `{ id: 'starter-hold', name: 'Held for seconds', measures: ['seconds'] }`, each with `updatedAt: STARTER_STAMP`.
- **exercises**: its `exercises` are exactly the seven in the Shape, in that order, with the ids, names, types and how-to text written there, character for character (each how-to is three lines of steps, then lines starting `Tip: `, `Avoid: `, `Easier: ` and `Harder: `), each with `updatedAt: STARTER_STAMP`.
- **plan**: its plan's name is `Bodyweight strength, over 50`, and its items are the whole routine on each of Monday, Wednesday and Friday, built exactly as in the Shape: 21 items, day by day, each with id `day + '-' + exerciseId` (for example `mon-chair-squat`).
- **list**: `TEMPLATES` is `[BODYWEIGHT_OVER_50]`.

## Shape
```ts
import type { Amounts, Exercise, PlanItem, Template, Weekday } from './types.ts'

export const STARTER_STAMP = '2026-12-01T00:00:00.000Z'

const EXERCISES: Exercise[] = [
  {
    id: 'wall-push-up', name: 'Wall push-up', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Stand facing a wall, a little more than an arm length away, and put your hands flat on it at shoulder height.\nBend your elbows to bring your chest towards the wall, keeping your body straight from head to heels.\nPush back to the start, breathing out as you push.\nTip: Keep your neck long and look at the wall, not down.\nAvoid: Letting your hips sag or stick out behind you.\nEasier: Stand a little closer to the wall.\nHarder: Use a kitchen counter or a sturdy table edge instead of the wall.',
  },
  {
    id: 'chair-squat', name: 'Chair squat', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Stand in front of a sturdy chair with your feet hip-width apart.\nSit back and down slowly until you touch the seat, keeping your knees in line with your toes.\nStand up again, without using your hands if you can.\nTip: Push your weight through your heels and keep your chest lifted.\nAvoid: Letting your knees fall in towards each other.\nEasier: Use your hands on the chair to help you stand.\nHarder: Pause just above the seat for two seconds before you sit.',
  },
  {
    id: 'glute-bridge', name: 'Glute bridge', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Lie on your back with your knees bent and your feet flat on the floor.\nSqueeze your buttocks and lift your hips until your body is straight from shoulders to knees.\nHold for one breath, then lower slowly.\nTip: Push through your heels and keep your knees pointing forward.\nAvoid: Arching your lower back at the top.\nEasier: Lift your hips only part of the way.\nHarder: Hold at the top for three breaths.',
  },
  {
    id: 'bird-dog', name: 'Bird dog', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Kneel on all fours with your hands under your shoulders and your knees under your hips.\nReach one arm forward and the opposite leg back, keeping your back flat and your hips level.\nCome back slowly and swap sides. One rep is both sides.\nTip: Move slowly, as if a cup of tea were balanced on your back.\nAvoid: Lifting the leg so high that your back arches.\nEasier: Move only the arm, or only the leg.\nHarder: Hold the reach for three seconds before coming back.',
  },
  {
    id: 'calf-raise', name: 'Calf raise', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Stand tall, holding the back of a sturdy chair for balance.\nRise slowly onto the balls of your feet.\nLower your heels slowly back to the floor.\nTip: Rise straight up, keeping your weight over your big toes.\nAvoid: Rolling your ankles outwards.\nEasier: Hold the chair with both hands.\nHarder: Lower your heels for a slow count of three.',
  },
  {
    id: 'step-up', name: 'Step-up', typeId: 'starter-reps', updatedAt: STARTER_STAMP,
    howTo: 'Stand facing a low step or the bottom stair, holding a rail or the wall.\nStep up with one foot, bring the other up beside it, then step down the same way.\nLead with the other foot next time. One rep is up and down with each foot leading once.\nTip: Put your whole foot on the step and push through your heel.\nAvoid: Pushing off with the foot left on the floor.\nEasier: Use a lower step, and hold the rail with both hands.\nHarder: Step up slowly, taking three seconds.',
  },
  {
    id: 'knee-plank', name: 'Plank on the knees', typeId: 'starter-hold', updatedAt: STARTER_STAMP,
    howTo: 'Lie face down, then lift yourself onto your forearms and knees, elbows under your shoulders.\nKeep a straight line from your shoulders to your knees, without letting your hips sag.\nHold the position, breathing normally.\nTip: Gently tighten your stomach, as if bracing for a cough.\nAvoid: Holding your breath.\nEasier: Do it standing, leaning your forearms on a wall.\nHarder: Hold for five seconds longer each week.',
  },
]

const ROUTINE: { exerciseId: string; sets: number; target: Amounts }[] = [
  { exerciseId: 'wall-push-up', sets: 2, target: { reps: 10 } },
  { exerciseId: 'chair-squat', sets: 2, target: { reps: 10 } },
  { exerciseId: 'glute-bridge', sets: 2, target: { reps: 10 } },
  { exerciseId: 'bird-dog', sets: 2, target: { reps: 8 } },
  { exerciseId: 'calf-raise', sets: 2, target: { reps: 12 } },
  { exerciseId: 'step-up', sets: 2, target: { reps: 8 } },
  { exerciseId: 'knee-plank', sets: 2, target: { seconds: 20 } },
]
const DAYS: Weekday[] = ['mon', 'wed', 'fri']
const ITEMS: PlanItem[] = DAYS.flatMap((day) => ROUTINE.map((r) => ({ id: day + '-' + r.exerciseId, day, exerciseId: r.exerciseId, sets: r.sets, target: { ...r.target } })))

export const BODYWEIGHT_OVER_50: Template = {
  id: 'bodyweight-over-50',
  name: 'Bodyweight strength, over 50',
  description: 'Seven gentle exercises using your own body weight, a wall, a sturdy chair and a step, three days a week. Start with one set of each if that is enough.',
  types: [
    { id: 'starter-reps', name: 'Counted in reps', measures: ['reps'], updatedAt: STARTER_STAMP },
    { id: 'starter-hold', name: 'Held for seconds', measures: ['seconds'], updatedAt: STARTER_STAMP },
  ],
  exercises: EXERCISES,
  plan: { name: 'Bodyweight strength, over 50', items: ITEMS },
}

export const TEMPLATES: Template[] = [BODYWEIGHT_OVER_50]
```

## Out of scope
Copying a template into the user's data (`templates.ts`).
