# exercise ExerciseGuideView.tsx

**File:** `src/exercise/ExerciseGuideView.tsx`
**Tests:** `tests/exercise-ExerciseGuideView.test.tsx`
**Depends on:** none

## Purpose
The Exercise planner's user guide, in plain words for someone using it for the first time. It starts with the
reminder to check with a doctor, and says the app gives no medical advice.

## Interface
```ts
import type { JSX } from 'react'

export const EXERCISE_GUIDE_SECTIONS: string[]

export function ExerciseGuideView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Exercise planner user guide` and a `<p>` reading `Exercise planner keeps a library of exercises, builds them into weekly plans, records the sets you do, and shows your progress over time. It is free, needs no account, and works without the internet.`
- **content**: the text is exactly this, in `GUIDE` (an array of `{ heading: string; paragraphs: string[] }`, not exported). The page renders each section as an `<h2>` followed by one `<p>` per paragraph. `EXERCISE_GUIDE_SECTIONS` is `GUIDE.map((s) => s.heading)`.
  Before you start:
    - Check with your doctor before starting a new exercise routine, especially if you have a heart, joint or balance problem, or have not exercised for a while.
    - Exercise planner keeps your plans and records what you did. It gives no medical advice, and its starter exercises are examples, not a prescription. Stop if anything hurts, and ask a doctor or physiotherapist what suits you.
  Starting from a template:
    - Open "Templates" in the menu and press "Use this template". It copies the template's exercises and plan into your own, and opens the new plan.
    - Your copy is yours to change. The template stays as it is, so you can copy it again later.
  Your plans:
    - A plan is a week of exercises. Open "Plans", type a name and press "Make plan", then add exercises day by day: pick the day, the exercise, how many sets and a target, such as 10 reps or 20 seconds, and press "Add to plan".
    - Tick "Use this plan on the Today page" for every plan you are following. To rename, copy or delete a plan, open "Plan options" at the bottom of its page.
    - Copy a plan to try changes without losing the original.
  Logging what you did:
    - The "Today" page shows today's exercises from every plan in use. Press "Log" beside one, fill in each set and press "Save sets".
    - To log another day, open the exercise from "Exercises" and change the date under "Log sets". A wrong entry can be deleted from the exercise's history.
  Seeing your progress:
    - Open "Progress", or an exercise's page, to see a line of your best set each day, with the same facts written out beside it.
    - The best set is the one with the most of the first thing the exercise counts: the most reps, the longest hold, the most kilograms.
  Your own exercises and types:
    - Open "Exercises" to add your own, with a few lines on how to do it. With your own Gemini key, "Write with Gemini" writes them for you to check before you save, and "Find exercises with Gemini" suggests up to five new ones from what you describe, such as a gentler alternative to sit-ups, each with why it fits and how to do it; nothing is added until you press "Add" under one. Gemini does not know your health, so ask your doctor or physiotherapist if you are unsure. Each exercise has a type, which says what you count: reps, seconds, kilograms or kilometres.
    - Open "Exercise types" to make a type of your own, such as "Weights", counted in reps and kilograms.
    - To rename an exercise, change its type or how-to, or delete it, open it and choose "Change this exercise". Deleting an exercise keeps the sets you logged.
  Drafting a plan with Gemini:
    - If you have added your own Gemini key in Settings, open "Draft a plan with Gemini" on the Plans page, or "Change this plan with Gemini" on a plan's page, and write what you would like, such as "three short sessions a week, nothing on the floor".
    - Gemini can only use exercises from your library. You see the draft first, and nothing is saved until you press the button under it. Gemini can make mistakes, so check the plan yourself.
  Backups and moving to another device:
    - Open "Import and export" and press "Download backup" now and then. To bring your plans back, or to move them to another phone, choose the file under "Restore a backup" and press "Restore backup".
    - At the top of "Import and export", "Ask an AI" helps another AI work with your plans. Write what you want and tick what it may see (your plans, exercises and the last four weeks of logs), then press "Copy prompt" to paste it into any AI, or "Open in Claude". With your own Gemini key you can also press "Ask Gemini here". Nothing is sent until you press one of these. Under "For AI assistants and other apps" is a link to the file format, which an AI or another app can use to write a file this app restores.
    - When Gemini answers in "Ask an AI", its answer opens rather than filling the page. A file it wrote can be saved with "Download Gemini's file", or put straight in with "Apply Gemini's changes"; press "Undo" to put back what it changed. A screen it built opens in a new tab with "Open Gemini's page", and "Save this page" keeps it under "Saved pages", where you can open, rename or delete it. A review in plain words opens in a new tab with "Open Gemini's answer".
    - To have the same plans on your phone and your computer, choose "Use Google Drive" in Settings on each and sign in with the same Google account. That choice is for all the apps. If you keep them in a folder instead, choose the folder once in Settings. It is remembered; if the browser needs your OK again, press Open the folder in the notice at the top.
    - The foot of every page shows the app's version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.
- **list-items**: no other elements.

## Out of scope
Links, pictures.
