import { SHARING_WORKS } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your plans are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Exercise planner server and no account.',
      'The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.',
      'A Google Drive sign-in lasts about an hour. The app renews it by itself when you open it, or when you move to another page, by going to Google and straight back. If Google needs an answer from you, press "Reconnect Google Drive"; until then your changes are saved on this device, and they sync once you have signed in.',
      'Exercise planner keeps its own file, separate from the other apps\', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-exercise-planner.json.',
      SHARING_WORKS
    ]
  },
  {
    heading: 'Exercises, types and templates are yours to change',
    paragraphs: [
      'What an exercise counts comes from its type, and a type is something you can add yourself, not something built into the app. Templates are ready-made plans the app comes with; using one copies it into your own plans.',
      'Deleting an exercise takes it out of your plans but keeps its logged sets, so tidying up never loses your history.',
      'A link on an exercise can be any web address starting https or http; any other kind is never shown as a link. Nothing from the website is loaded until you press the link, and then it opens in a new tab. Links travel in backups and in plans you send, so check a link in a file someone else gave you before you press it.'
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
      'Only opening Exercise planner for the first time, syncing with Google Drive if you choose it, sharing with someone, and the AI helper. Everything else works offline: with a folder or Google Drive too, each device keeps its own copy, opens from it, saves to it first and syncs by itself when it can.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. Only what you write, the names of your exercises, the names of your exercise types with what each counts, and, when you change a plan, that plan\'s days, sets and targets are sent, and only when you press "Ask Gemini" or "Write with Gemini". The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.',
      'The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your plans, exercises and the last four weeks of logs). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.',
      '"Update with an AI" on a plan\'s page sends nothing by itself. "Send to Gemini" sends the prompt you can read under "The prompt": what you wrote, that plan, your exercises with their types, and the last four weeks of logs. "Copy the prompt" sends nothing, and "Open in Claude" puts the prompt in a claude.ai address. The answer is checked as a draft is, and nothing is saved until you import the days you ticked, as a new version of the plan beside the old one.',
      'A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini\'s changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.',
      'The app checks Gemini\'s answer. In a plan draft, anything that names an exercise you do not have, or a day or number that does not make sense, is left out, and you are told how many. Suggested exercises must use one of your types and a name you do not already have, and at most five are shown. Nothing is saved until you press the button under the draft or under the suggestion.'
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every exercise, type, plan and logged set. Restoring it brings everything in it back as it was, and keeps anything that is not in it.'
    ]
  }
]

export const EXERCISE_HOW_SECTIONS = HOW.map((s) => s.heading)

export function ExerciseHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Exercise planner works</h1>
      {HOW.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </section>
      ))}
    </section>
  )
}
