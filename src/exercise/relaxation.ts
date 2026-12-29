import { move, onDays, TIMED } from './templateParts.ts'
import type { Exercise, Template } from './types.ts'

const EXERCISES: Exercise[] = [
  move('slow-breathing', 'Slow breathing', TIMED, [
    'Sit, stand or lie comfortably, and loosen any tight clothes.',
    'Breathe in gently through your nose, counting slowly up to five, and let your belly rise.',
    'Breathe out gently through your mouth, counting up to five again, and carry on.',
    'Tip: Let the breath go as deep as is comfortable, without forcing it.',
    'Avoid: Carrying on if you feel dizzy or panicky. Breathe normally, and try another way to relax.',
    'Easier: Count to three.',
    'Harder: Carry on for ten minutes.',
  ], { links: [{ name: 'Breathing exercises for stress, NHS', url: 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/' }] }),
  move('muscle-relaxation', 'Tense and relax your muscles', TIMED, [
    'Sit or lie somewhere quiet.',
    'As you breathe in, gently tighten one part of your body, such as your hands. As you breathe out, let it go.',
    'Notice the difference, then move on: face, shoulders, arms, stomach, legs and feet.',
    'Tip: Tighten only enough to feel it.',
    'Avoid: Tightening any part that is sore or injured.',
    'Easier: Do only your hands, shoulders and face.',
    'Harder: Go through your whole body twice.',
  ], { links: [{ name: 'Muscle relaxation step by step, Veterans Health Library', url: 'https://www.veteranshealthlibrary.va.gov/145,895_VA' }] }),
  move('body-scan', 'Body scan', TIMED, [
    'Lie down or sit comfortably, and close your eyes if you like.',
    'Move your attention slowly from your head down to your feet, stopping at each part.',
    'Notice how each part feels, warm, tight or nothing at all, without trying to change it.',
    'Tip: When your mind wanders, bring it gently back to where you were.',
    'Avoid: Trying hard to relax. Noticing is enough.',
    'Easier: Scan only your shoulders, hands and feet.',
    'Harder: Take a minute over each part.',
  ], { links: [{ name: 'Relaxation techniques to listen to, NHS Foundation Trust', url: 'https://selfhelp.cntw.nhs.uk/more-options/relaxation-techniques' }] }),
  move('mindful-walk', 'Mindful walk', TIMED, [
    'Walk slowly somewhere safe and pleasant, with your phone put away.',
    'Notice your feet touching the ground, the air on your skin, and what you can see and hear.',
    'When you start thinking about something else, come back to your next step.',
    'Tip: Pick one sense at a time.',
    'Avoid: Closing your eyes, or walking close to traffic.',
    'Easier: Sit by a window or outside, and notice what is around you.',
    'Harder: Walk for a few minutes longer.',
  ], { links: [{ name: 'Mindfulness, NHS', url: 'https://www.nhs.uk/mental-health/self-help/tips-and-support/mindfulness/' }] }),
]

export const RELAXATION: Template = {
  id: 'relaxation-breathing',
  name: 'Relaxation and breathing',
  whoFor: 'Anyone who wants to feel calmer, including on days when they cannot do physical exercise.',
  description: 'Five minutes of slow breathing every day, and ten minutes of one other way to relax on six days a week. It needs no equipment.',
  caution: 'These activities can help you feel calmer, but they do not replace care for your mental health. If you often feel very worried or low, talk to your doctor. Never do them while driving.',
  types: [TIMED],
  exercises: EXERCISES,
  plan: {
    name: 'Relaxation and breathing',
    items: [
      ...onDays(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'], [{ exerciseId: 'slow-breathing', sets: 1, target: { seconds: 300 } }]),
      ...onDays(['mon', 'thu'], [{ exerciseId: 'muscle-relaxation', sets: 1, target: { seconds: 600 } }]),
      ...onDays(['tue', 'fri'], [{ exerciseId: 'body-scan', sets: 1, target: { seconds: 600 } }]),
      ...onDays(['wed', 'sat'], [{ exerciseId: 'mindful-walk', sets: 1, target: { seconds: 600 } }]),
    ],
  },
}
