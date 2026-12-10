import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your trips are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs your trips to your other computers. There is no Trip planner server and no account.',
      'Trip planner keeps its own file, separate from Planner\'s, so the two apps never mix.'
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      'Only opening Trip planner for the first time, and the AI helper. Everything else works offline.'
    ]
  },
  {
    heading: 'Who can see your trips',
    paragraphs: [
      'Only you, and anyone who can use your device or your synced folder. The people who make Trip planner never see your trips.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. Only the email you paste is sent to Google, and only when you press "Read the email". Nothing is saved until you press "Save booking".'
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every trip, booking and to-do. Restoring it brings every trip in it back as it was, and keeps any trips that are not in it.'
    ]
  },
  {
    heading: 'Working with Claude',
    paragraphs: [
      'Claude never sees your trips by itself. When you give it the prompt from "Import and export", it reads your booking emails and writes a trip for you to paste in.'
    ]
  }
]

export const TRIP_HOW_SECTIONS = HOW.map((s) => s.heading)

export function TripHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Trip planner works</h1>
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
