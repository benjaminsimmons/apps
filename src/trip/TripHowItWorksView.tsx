import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your trips are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs your trips to your other computers. There is no Trip planner server and no account.',
      'The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.',
      'A Google Drive sign-in lasts about an hour. The app renews it by itself when you open it, or when you move to another page, by going to Google and straight back. If Google needs an answer from you, press "Reconnect Google Drive"; until then your changes are saved on this device, and they sync once you have signed in.',
      'Trip planner keeps its own file, separate from the other apps\', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-trip-planner.json.',
      'When you share with someone, each of you keeps your own file in your own Google Drive. Each app reads the other person\'s file, merges any newer changes into yours and saves them, so both files end up the same. A small file in your own Drive, sharing.json, lists who you share each app with, and anyone who stopped sharing until you press OK on the note about it. If the other person\'s file cannot be found on checks about a minute apart, they have stopped sharing, so the app takes their access to your file away too. Nothing is kept anywhere else.'
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      'Only opening Trip planner for the first time, syncing with Google Drive if you choose it, sharing with someone, and the AI helper. Everything else works offline: with a folder or Google Drive too, each device keeps its own copy, opens from it, saves to it first and syncs by itself when it can.'
    ]
  },
  {
    heading: 'Who can see your trips',
    paragraphs: [
      'Only you, anyone who can use your device, your synced folder or your Google account, and anyone you share with. What someone already has from you stays in their file after you stop sharing, and anyone they share with sees it too. The people who make Trip planner never see your trips.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. Only the email you paste is sent to Google, and only when you press "Read the email". Nothing is saved until you press "Save booking". The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.',
      '"Ask an AI" sends Gemini only the parts you tick under "What it may see", and only when you press a Gemini button. A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Undo" puts back what "Apply Gemini\'s changes" changed and removes what it added.'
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
