import type { JSX } from 'react'

export const HOW_SECTIONS: string[] = [
  'Where your tasks are kept',
  'What needs the internet',
  'Who can see your tasks',
  'Keeping a phone and a computer in step',
  'Reminders',
  'The AI helper',
  'Working with Claude',
]

export function HowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Planner works</h1>
      
      <h2>Where your tasks are kept</h2>
      <p>Your tasks are stored right in this browser on this device. If you choose a folder in Settings, they'll sync to your other computers through OneDrive, Dropbox, or Google Drive for desktop.</p>
      <p>There's no Planner server and no account needed.</p>
      
      <h2>What needs the internet</h2>
      <p>Only opening Planner for the first time and using the AI helper require an internet connection. Everything else works offline, with no setup required.</p>
      
      <h2>Who can see your tasks</h2>
      <p>Only you can see your tasks, and anyone who has access to your device or your synced folder. The people who make Planner never see them.</p>
      
      <h2>Keeping a phone and a computer in step</h2>
      <p>Two computers can share a synced folder. To move tasks to a phone, download a backup and restore it there. When both changed the same task, the most recent change is kept.</p>
      
      <h2>Reminders</h2>
      <p>Planner creates a calendar file that your own calendar app will show as an alert.</p>
      
      <h2>The AI helper</h2>
      <p>The AI helper is optional. It uses your own Gemini key from Google. Only the task's name and notes are sent to Google, only when you press "Suggest steps with Gemini".</p>
      
      <h2>Working with Claude</h2>
      <p>Claude can use Planner's screens in your browser when you ask it to. It has no other way in.</p>
    </section>
  )
}
