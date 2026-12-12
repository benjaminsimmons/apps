import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your meals are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Menu planner server and no account.',
      "Menu planner keeps its own file, separate from the other apps', so they never mix."
    ]
  },
  {
    heading: 'Listening for dates',
    paragraphs: [
      '"Speak the dates" uses your browser\'s own speech recognition. Some browsers send the sound to their maker, such as Google for Chrome, to turn it into words; the app only receives the words. Where a browser cannot listen, you type instead.',
      'The app reads the dates itself, and matches each food to this week\'s ingredients by the words they share.'
    ]
  },
  {
    heading: 'How the week is put in order',
    paragraphs: [
      'Each meal takes the earliest best-before date among its ingredients. Meals are put on days from the earliest date to the latest, and meals with no dates come last. Meals with the same date stay next to each other.'
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      'Only opening Menu planner for the first time, listening in browsers that turn speech into words online, and the AI helper. Everything else works offline.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. Only the words you ask it to read, today\'s date and the names of this week\'s food are sent, and only when you press "Ask Gemini to read it".'
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every meal and this week\'s plan. Restoring it brings every meal in it back as it was, and keeps any meals that are not in it.'
    ]
  }
]

export const MENU_HOW_SECTIONS = HOW.map((s) => s.heading)

export function MenuHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Menu planner works</h1>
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
