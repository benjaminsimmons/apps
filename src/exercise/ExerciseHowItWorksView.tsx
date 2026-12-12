import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your plans are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Exercise planner server and no account.',
      "Exercise planner keeps its own file, separate from the other apps', so they never mix."
    ]
  },
  {
    heading: 'Exercises, types and templates are yours to change',
    paragraphs: [
      'What an exercise counts comes from its type, and a type is something you can add or change yourself, not something built into the app. Templates are ready-made plans the app comes with; using one copies it into your own plans.',
      'Deleting an exercise takes it out of your plans but keeps its logged sets, so tidying up never loses your history.'
    ]
  },
  {
    heading: 'How progress is worked out',
    paragraphs: [
      'For each day you logged an exercise, the app takes the best set, judged by the first thing its type counts. The line joins those days in order, evenly spaced, and the sentence beside it says where you started, where you are now and your best.'
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      'Only opening Exercise planner for the first time, Google Drive if you choose it, and the AI helper. Everything else works offline.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. Only what you write, the names of your exercises, and the names of your exercise types with what each counts are sent, and only when you press "Ask Gemini" or "Write with Gemini".',
      "The app checks Gemini's answer. In a plan draft, anything that names an exercise you do not have, or a day or number that does not make sense, is left out, and you are told how many. Suggested exercises must use one of your types and a name you do not already have, and at most five are shown. Nothing is saved until you press the button under the draft or under the suggestion."
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every exercise, type, plan and logged set. Restoring it brings everything in it back as it was, and keeps anything that is not in it.'
    ]
  }
] as const

export const EXERCISE_HOW_SECTIONS = HOW.map((s) => s.heading)

export function ExerciseHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Exercise planner works</h1>
      {HOW.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </section>
      ))}
    </section>
  )
}
