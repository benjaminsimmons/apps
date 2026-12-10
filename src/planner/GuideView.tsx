import type { JSX } from 'react'

export const GUIDE_SECTIONS: string[] = [
  'Getting started',
  'My Day',
  'Important and Planned',
  'Lists',
  'Steps, due dates and notes',
  'Reminders',
  'Repeating tasks',
  'Moving from Microsoft To Do',
  'Backups and other devices',
  'Planning extras',
  'Using Planner with Claude',
]

export function GuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Planner user guide</h1>
      <p>Planner keeps your to-do lists on your phone or computer. It is free, needs no account, and works without the internet.</p>
      
      <h2>Getting started</h2>
      <p>Open Planner and type in the "Add a task" box. Press Enter to add it to your list. When you finish a task, tick the circle next to it.</p>
      <p>You can add Planner to your home screen (on iPhone: Share, then Add to Home Screen) so it works like an app. Each person uses their own phone or computer and has their own lists.</p>
      
      <h2>My Day</h2>
      <p>My Day is a fresh list for today. Add a task to it by tapping the "Add to My Day" button in the task's details.</p>
      <p>Each new day, My Day empties itself. The tasks you add stay in their lists.</p>
      
      <h2>Important and Planned</h2>
      <p>The star marks a task as important. You can see all your important tasks in the "Important" view.</p>
      <p>Planned shows every task with a due date, soonest first.</p>
      
      <h2>Lists</h2>
      <p>Make a new list by tapping "New list".</p>
      <p>You can rename or delete a list from "List options" under its name.</p>
      
      <h2>Steps, due dates and notes</h2>
      <p>Tap a task's name to open its details. Then add steps, a due date, notes, or move it to another list.</p>
      <p>Press "Save changes" when you're done.</p>
      
      <h2>Reminders</h2>
      <p>Set a reminder time and press "Save changes". Then press "Download reminder".</p>
      <p>Open the file it saves to add it to your phone's calendar. This will alert you when the time comes.</p>
      <p>Planner cannot send alerts by itself.</p>
      
      <h2>Repeating tasks</h2>
      <p>Choose how often a task repeats in "Repeat".</p>
      <p>When you tick it off, the next one appears with the next due date.</p>
      
      <h2>Moving from Microsoft To Do</h2>
      <p>Planner cannot open Microsoft To Do itself. Use "Ask Claude to import from Microsoft To Do" on the "Import and export" page.</p>
      <p>Or copy your tasks into the "Tasks to import" box, one per line.</p>
      
      <h2>Backups and other devices</h2>
      <p>Download backup regularly. Settings lets you save to a folder or Google Drive.</p>
      <p>This lets a phone and a computer share the same lists. Changes from both are merged.</p>
      
      <h2>Planning extras</h2>
      <p>Switch on "Show areas, priorities and Focus plans" in Settings.</p>
      <p>Areas group lists (such as Home and Work). A Focus plan is a goal with an end date and the tasks for it.</p>
      
      <h2>Using Planner with Claude</h2>
      <p>Claude in Chrome can use Planner's screens for you. For example, to add tasks it finds in your email.</p>
      <p>The "For AI assistants" page tells Claude how to use Planner.</p>
      <p>Claude only does what you ask, through the same buttons you use.</p>
    </section>
  )
}
