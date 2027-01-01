import { sharingGuide } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const GUIDE = [
  {
    heading: 'Before you start',
    paragraphs: [
      'Check with your doctor before starting a new exercise routine, especially if you have a heart, joint or balance problem, or have not exercised for a while.',
      'Exercise planner keeps your plans and records what you did. It gives no medical advice, and its starter exercises are examples, not a prescription. Stop if anything hurts, and ask a doctor or physiotherapist what suits you.'
    ]
  },
  {
    heading: 'Starting from a template',
    paragraphs: [
      'Open "Templates" in the menu for ready-made plans: Getting started, Bodyweight strength (over 50), Building strength, Training around a sore knee, and Relaxation and breathing. Each says who it is for.',
      'Press "Use this template" under the one you want. It copies the template\'s exercises and plan into your own, and opens the new plan.',
      'Your copy is yours to change. The template stays as it is, so you can copy it again later.'
    ]
  },
  {
    heading: 'Your plans',
    paragraphs: [
      'A plan is a week of exercises. Open "Plans", type a name and press "Make plan", then add exercises day by day: pick the day, the exercise, how many sets and a target, such as 10 reps or 20 seconds (10 minutes is 600 seconds), and press "Add to plan".',
      'Tick "Use this plan on the Today page" for every plan you are following. To rename, copy or delete a plan, open "Plan options" at the bottom of its page.',
      'Copy a plan to try changes without losing the original.'
    ]
  },
  {
    heading: 'Logging what you did',
    paragraphs: [
      'The "Today" page shows today\'s exercises from every plan in use. Press "Log" beside one, fill in each set and press "Save sets".',
      'To time the rest between sets, choose how long under "Rest between sets" in the same form and press "Start rest". The time left stays at the bottom of the page, and a sound plays when it is over; press "Stop" to end it early. The length is remembered on this device. Keep the page open: a phone does not play the sound while it is locked, showing another app or, on an iPhone, set to silent.',
      'To log another day, open the exercise from "Exercises" and change the date under "Log sets". A wrong entry can be deleted from the exercise\'s history.'
    ]
  },
  {
    heading: 'Seeing your progress',
    paragraphs: [
      'Open "Progress", or an exercise\'s page, to see a line of your best set each day, with the same facts written out beside it.',
      'The best set is the one with the most of the first thing the exercise counts: the most reps, the longest hold, the most kilograms. For an exercise that counts reps with a weight, the line follows the reps; the weights are in its history.'
    ]
  },
  {
    heading: 'Your own exercises and types',
    paragraphs: [
      'Open "Exercises" to add your own, with a few lines on how to do it. With your own Gemini key, "Write with Gemini" writes them for you to check before you save, and "Find exercises with Gemini" suggests up to five new ones from what you describe, such as a gentler alternative to sit-ups, each with why it fits and how to do it; nothing is added until you press "Add" under one. Gemini does not know your health, so ask your doctor or physiotherapist if you are unsure. Each exercise has a type, which says what you count: reps, seconds, kilograms or kilometres.',
      'An exercise can have links to web pages, such as a video showing how to do it. Press "Add a link" while adding the exercise, or under "Change this exercise", paste the address and give it a name if you like. Each link is a button on the exercise, in your plans and on the "Today" page, and opens in a new tab.',
      'Open "Exercise types" to make a type of your own, such as "Weights", counted in reps and kilograms.',
      'To rename an exercise, change its type, how-to or links, or delete it, open it and choose "Change this exercise". Deleting an exercise keeps the sets you logged.'
    ]
  },
  {
    heading: 'Changing a whole plan at once',
    paragraphs: [
      'On a plan\'s page, open "Quick changes" and pick one: raise or lower every target by a percentage, add or take off a set everywhere, copy or move a day, swap one exercise for another, or set the targets from what you last logged (the best set of the last day you logged each exercise; the heaviest, when it counts kilograms). None of these uses an AI. Reps are rounded to whole numbers, seconds to the nearest 5, kilograms to the nearest half and kilometres to one decimal.',
      'What would change shows for each day before anything is saved. Press "Change this plan" to make it, with "Undo" under it until you make another change, or "Save as a new plan" to keep this one and carry on with the next version. To repeat a week, choose "Keep it the same, as a new plan for next week". Raise targets only when the current ones feel comfortable, and ask your doctor or physiotherapist if you are unsure.'
    ]
  },
  {
    heading: 'Drafting a plan with Gemini',
    paragraphs: [
      'If you have added your own Gemini key in Settings, open "Draft a plan with Gemini" on the Plans page, or "Change this plan with Gemini" on a plan\'s page, and write what you would like, such as "three short sessions a week, nothing on the floor".',
      'Gemini can only use exercises from your library. You see the draft first, and nothing is saved until you press the button under it. Gemini can make mistakes, so check the plan yourself.'
    ]
  },
  {
    heading: 'Updating a plan with an AI',
    paragraphs: [
      'On a plan\'s page, open "Update with an AI" and write what should change, or press a ready-made request: "Recovery week", "Swap around an injury or missing equipment", "Fit each session into 30 minutes", "Next week from my logs" or "Add a warm-up and cool-down". A ready-made request is added to what you wrote, so you can say more, such as which knee is sore.',
      'Press "Copy the prompt" and paste it into any AI, or press "Open in Claude". With your own Gemini key you can also press "Send to Gemini". The prompt holds the plan, your exercises and the last four weeks of logs; open "The prompt" to read it first. Paste the other AI\'s answer into "The AI\'s answer" and press "Read the answer".',
      'You then see each day the answer changes, with what you have now and what is new under "Show all". Tick the days you want and press "Import ticked", or press "Import all". They are saved as a new version of the plan, such as "Gentle start (version 2)", which takes the old one\'s place on the Today page. The old plan keeps its exercises as they were, so you can go back to it from "Plans".'
    ]
  },
  sharingGuide({
    why: 'To give someone a workout plan, or train to the same one', ticks: 'Tick the plans to share: the exercises in a plan go with it.', apart: 'Your workout log and saved pages are shared only when you tick them.',
    also: ['Which plans are in use, your notes on an exercise and the words you asked Gemini with are never shared. A plan that comes in is not in use until you say so.'],
  }),
  {
    heading: 'Backups and moving to another device',
    paragraphs: [
      'Open "Import and export" and press "Download backup" now and then. To bring your plans back, or to move them to another phone, choose the file under "Restore a backup" and press "Restore backup".',
      'At the top of "Import and export", "Ask an AI" helps another AI work with your plans. Write what you want and tick what it may see (your plans, exercises and the last four weeks of logs), then press "Copy prompt" to paste it into any AI, or "Open in Claude". With your own Gemini key you can also press "Ask Gemini here". Nothing is sent until you press one of these. Under "For AI assistants and other apps" is a link to the file format, which an AI or another app can use to write a file this app restores.',
      'When Gemini answers in "Ask an AI", its answer opens rather than filling the page. A file it wrote can be saved with "Download Gemini\'s file", or put straight in with "Apply Gemini\'s changes"; press "Undo" to put back what it changed. A screen it built opens in a new tab with "Open Gemini\'s page", and "Save this page" keeps it under "Saved pages", where you can open, rename or delete it. A review in plain words opens in a new tab with "Open Gemini\'s answer".',
      'To have the same plans on your phone and your computer, choose "Use Google Drive" in Settings on each and sign in with the same Google account. That choice is for all the apps. If you keep them in a folder instead, choose the folder once in Settings. It is remembered; if the browser needs your OK again, press Open the folder in the notice at the top.',
      'The foot of every page shows the app\'s version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.'
    ]
  }
]

export const EXERCISE_GUIDE_SECTIONS = GUIDE.map((s) => s.heading)

export function ExerciseGuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Exercise planner user guide</h1>
      <p>Exercise planner keeps a library of exercises, builds them into weekly plans, records the sets you do, and shows your progress over time. It is free, needs no account, and works without the internet.</p>
      
      {GUIDE.map((section) => (
        <>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </>
      ))}
    </section>
  )
}
