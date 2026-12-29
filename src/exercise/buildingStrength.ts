import { HELD, IN_REPS, move, onDays, WITH_WEIGHT } from './templateParts.ts'
import type { Exercise, Template } from './types.ts'

const DUMBBELLS = 'dumbbells, or filled water bottles'

const EXERCISES: Exercise[] = [
  move('goblet-squat', 'Squat holding a weight', WITH_WEIGHT, [
    'Stand with your feet a little wider than your hips, holding one weight close to your chest with both hands.',
    'Bend your hips and knees to lower as far as is comfortable, keeping your heels down.',
    'Push through your whole foot to stand up again.',
    'Tip: Keep your chest lifted and your knees in line with your toes.',
    'Avoid: Letting your knees fall in towards each other.',
    'Easier: Leave out the weight, or sit down to a chair and stand up.',
    'Harder: Take three seconds to lower.',
  ], { equipment: DUMBBELLS }),
  move('push-up', 'Push-up', IN_REPS, [
    'Start with your hands on the floor a little wider than your shoulders, your legs straight behind you.',
    'Bend your elbows to lower your chest towards the floor, keeping your body in one straight line.',
    'Push back up, breathing out as you push.',
    'Tip: Tighten your stomach before you lower.',
    'Avoid: Letting your hips sag.',
    'Easier: Put your knees on the floor, or your hands on a sturdy bench.',
    'Harder: Pause for a second just above the floor.',
  ]),
  move('dumbbell-row', 'One-arm row', WITH_WEIGHT, [
    'Put one hand on a sturdy bench or chair and lean forward with a flat back, a weight in your other hand.',
    'Pull the weight up towards your hip, keeping your elbow close to your side.',
    'Lower it slowly until your arm is straight. Do all the reps, then swap arms. One set is both arms.',
    'Tip: Move your shoulder blade back as you pull.',
    'Avoid: Twisting your body to lift the weight.',
    'Easier: Use a lighter weight.',
    'Harder: Hold for two seconds at the top.',
  ], { equipment: DUMBBELLS + ', and a sturdy bench or chair' }),
  move('dumbbell-hip-hinge', 'Hip hinge with weights', WITH_WEIGHT, [
    'Stand with your feet hip-width apart, a weight in each hand in front of your thighs.',
    'With your knees slightly bent, push your hips back and slide the weights down your legs, keeping your back flat.',
    'Stop when you feel a stretch behind your thighs, then stand tall again.',
    'Tip: Keep the weights close to your legs.',
    'Avoid: Rounding your back.',
    'Easier: Practise without weights, with your hands on your hips.',
    'Harder: Take three seconds to lower.',
  ], { equipment: DUMBBELLS }),
  move('overhead-press', 'Overhead press', WITH_WEIGHT, [
    'Stand tall with a weight in each hand at shoulder height.',
    'Press the weights up until your arms are nearly straight.',
    'Lower them slowly back to your shoulders.',
    'Tip: Tighten your stomach and buttocks as you press.',
    'Avoid: Arching your lower back.',
    'Easier: Sit on a sturdy chair, or press one arm at a time.',
    'Harder: Pause for a second at the top.',
  ], { equipment: DUMBBELLS }),
  move('front-plank', 'Plank', HELD, [
    'Lie face down, then lift onto your forearms and toes, elbows under your shoulders.',
    'Keep a straight line from your head to your heels.',
    'Hold the position, breathing normally.',
    'Tip: Squeeze your buttocks to keep your hips level.',
    'Avoid: Holding your breath.',
    'Easier: Put your knees on the floor.',
    'Harder: Hold for five seconds longer each week.',
  ]),
]

const LINK = { name: 'Strength training for beginners, healthdirect', url: 'https://www.healthdirect.gov.au/healthy-living/physical-activity/strength-training-for-beginners' }

export const BUILDING_STRENGTH: Template = {
  id: 'building-strength',
  name: 'Building strength',
  whoFor: 'People who already exercise comfortably and want to get stronger.',
  description: 'Six exercises for the whole body, two days a week, with a pair of dumbbells or filled water bottles, and a sturdy bench or chair. Warm up for five minutes first. Pick a weight you can lift with good form for every rep, and go up a little when all the sets feel easy.',
  types: [IN_REPS, WITH_WEIGHT, HELD],
  exercises: EXERCISES.map((e) => ({ ...e, links: [{ ...LINK }] })),
  plan: {
    name: 'Building strength',
    items: onDays(['mon', 'thu'], [
      { exerciseId: 'goblet-squat', sets: 3, target: { reps: 10 } },
      { exerciseId: 'push-up', sets: 3, target: { reps: 8 } },
      { exerciseId: 'dumbbell-row', sets: 3, target: { reps: 10 } },
      { exerciseId: 'dumbbell-hip-hinge', sets: 3, target: { reps: 10 } },
      { exerciseId: 'overhead-press', sets: 3, target: { reps: 8 } },
      { exerciseId: 'front-plank', sets: 3, target: { seconds: 20 } },
    ]),
  },
}
