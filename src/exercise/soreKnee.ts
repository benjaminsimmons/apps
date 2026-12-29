import { BODYWEIGHT_EXERCISES } from './starter.ts'
import { IN_REPS, move, onDays, TIMED } from './templateParts.ts'
import type { Exercise, Template } from './types.ts'

const KNEE_EXERCISES = { name: 'Exercises for the knees, Arthritis UK', url: 'https://www.arthritis-uk.org/information-and-support/living-with-arthritis/health-and-wellbeing/exercising-with-arthritis/exercises-for-healthy-joints/exercises-for-the-knees/' }
const KNEE_PAIN = { name: 'Knee pain and when to see a doctor, healthdirect', url: 'https://www.healthdirect.gov.au/symptoms/aches-and-pains/knee-pain' }
const STOP = 'Stop if your knee hurts more than before you started, and ask your doctor or physiotherapist.'

const EXERCISES: Exercise[] = [
  move('knee-press-towel', 'Knee press on a towel', IN_REPS, [
    'Sit on a bed or the floor with your legs straight and a rolled-up towel under one knee.',
    'Gently press the back of your knee down into the towel and pull your toes towards you.',
    'Hold for five seconds, then relax. Do all the reps, then swap legs. One set is both legs.',
    'Tip: You should feel the front of your thigh tighten.',
    'Avoid: Holding your breath.',
    'Easier: Press more gently, or for two seconds.',
    'Harder: Do a second set.',
    STOP,
  ], { equipment: 'a rolled-up towel', links: [KNEE_EXERCISES, KNEE_PAIN] }),
  move('lying-leg-raise', 'Straight-leg raise, lying down', IN_REPS, [
    'Lie on your back on a bed or the floor, with one knee bent and the other leg straight.',
    'Lift the straight leg just off the bed or floor.',
    'Hold for five seconds, then lower it slowly. Do all the reps, then swap legs. One set is both legs.',
    'Tip: Tighten your thigh before you lift.',
    'Avoid: Arching your back.',
    'Easier: Hold for two seconds.',
    'Harder: Do a second set.',
    STOP,
  ], { links: [KNEE_EXERCISES] }),
  move('seated-leg-raise', 'Straight-leg raise, sitting', IN_REPS, [
    'Sit back in a sturdy chair with your back straight.',
    'Straighten one leg out in front of you, as far as is comfortable.',
    'Hold for five seconds, then lower it slowly. Do all the reps, then swap legs. One set is both legs.',
    'Tip: Keep your thigh on the seat.',
    'Avoid: Swinging the leg up.',
    'Easier: Straighten the leg only part of the way.',
    'Harder: Build up to holding for ten seconds.',
    STOP,
  ], { equipment: 'a sturdy chair', links: [KNEE_EXERCISES] }),
  move('seated-twist', 'Upper-body twist, sitting', IN_REPS, [
    'Sit upright on a sturdy chair with your feet flat, your arms crossed and your hands on your shoulders.',
    'Turn your upper body to one side as far as is comfortable, without moving your hips.',
    'Hold for five seconds, then turn to the other side. One rep is both sides.',
    'Tip: Grow tall before you turn.',
    'Avoid: Forcing the turn.',
    'Easier: Turn only part of the way.',
    'Harder: Do a second set.',
  ], { equipment: 'a sturdy chair', links: [{ name: 'Sitting exercises, NHS', url: 'https://www.nhs.uk/live-well/exercise/sitting-exercises/' }] }),
  move('picture-your-activity', 'Picture yourself moving well', TIMED, [
    'Sit or lie somewhere quiet and close your eyes.',
    'Picture an activity you are missing, such as your sport, a walk or a dance.',
    'Go through one part of it slowly, as if you were doing it well: what you see, hear and feel.',
    'Tip: See it through your own eyes, at its real speed.',
    'Avoid: Worrying if your mind wanders. Just start that part again.',
    'Easier: Picture one single movement.',
    'Harder: Add detail, such as the place, the sounds and the people.',
  ]),
]

export const SORE_KNEE: Template = {
  id: 'sore-knee',
  name: 'Training around a sore knee',
  whoFor: 'People with a sore knee who cannot train normally, once a doctor or physiotherapist has said these exercises suit them.',
  description: 'Gentle thigh exercises done sitting or lying down, upper-body work that includes a standing wall push-up, and a few minutes picturing the activity you are missing, three days a week. It needs a sturdy chair, a towel and a wall.',
  caution: 'Show this plan to your doctor or physiotherapist before you start, above all after an injury or an operation. See a doctor first if you cannot move the knee or put weight on it, if it locks or gives way, or if it is very painful. Get urgent care if it is badly swollen, has changed shape, is hot and red with a fever, or was hurt in a major injury.',
  types: [IN_REPS, TIMED],
  exercises: [...EXERCISES, ...BODYWEIGHT_EXERCISES.filter((e) => e.id === 'wall-push-up')],
  plan: {
    name: 'Training around a sore knee',
    items: onDays(['mon', 'wed', 'fri'], [
      { exerciseId: 'knee-press-towel', sets: 1, target: { reps: 5 } },
      { exerciseId: 'lying-leg-raise', sets: 1, target: { reps: 5 } },
      { exerciseId: 'seated-leg-raise', sets: 1, target: { reps: 5 } },
      { exerciseId: 'wall-push-up', sets: 2, target: { reps: 8 } },
      { exerciseId: 'seated-twist', sets: 1, target: { reps: 5 } },
      { exerciseId: 'picture-your-activity', sets: 1, target: { seconds: 300 } },
    ]),
  },
}
