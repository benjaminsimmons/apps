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
      <p>Your tasks are stored in this browser on this device. You can choose to save them to a folder or your own Google Drive in Settings. There is no Planner server and no account required.</p>
      
      <h2>What needs the internet</h2>
      <p>Only opening Planner for the first time, accessing Google Drive, and using the AI helper require an internet connection. Everything else works offline once you've set up your preferences.</p>
      
      <h2>Who can see your tasks</h2>
      <p>Your tasks are only visible to you and anyone who has access to your device or your Google Drive. The people who make Planner never see your tasks.</p>
      
      <h2>Keeping a phone and a computer in step</h2>
      <p>Both your phone and computer save to the same Google Drive or folder. When both devices change the same task, the most recent change is kept.</p>
      
      <h2>Reminders</h2>
      <p>Planner creates a calendar file that your own calendar app shows as an alert.</p>
      
      <h2>The AI helper</h2>
      <p>The AI helper is optional. It uses your own Gemini key from Google. Only the task's name and notes are sent to Google, only when you press "Suggest steps with Gemini".</p>
      
      <h2>Working with Claude</h2>
      <p>Claude can use Planner's screens in your browser when you ask it to. It has no other way in.</p>
    </section>
  )
}
