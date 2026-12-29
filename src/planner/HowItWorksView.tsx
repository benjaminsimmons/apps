import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your tasks are kept',
    paragraphs: [
      "In this browser on this device, unless you choose a folder or Google Drive in Settings. A folder inside OneDrive, Dropbox or Google Drive for desktop syncs to your other computers. There is no Planner server and no account. In Google Drive, Planner's file is named with your Google address, such as you@gmail.com-planner.json. The documents of AI work finished more than a day ago are in files of their own beside it, one for each task, with planner-finished-work in their names. Planner reads one only when it moves that task's documents, when you open them or the task again, and for a backup, which includes them; if you change where Planner saves in Settings, it copies them to the new place while it is open. Files you attach to tasks go in a folder called Planner attachments, in your Google Drive or in the folder you chose, with one folder for each task.",
      "The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just Planner.",
      "A Google Drive sign-in lasts about an hour. The app renews it by itself when you open it, or when you move to another page, by going to Google and straight back. If Google needs an answer from you, press \"Reconnect Google Drive\"; until then your changes are saved on this device, and they sync once you have signed in.",
      "When you finish a Focus plan, the tasks still to do leave it, so Planner first notes in your file which ones they were. The plan's sprint review reads that note to list what carried over. A plan finished before Planner kept the note has none, so its review lists no carried-over tasks. The Plan a sprint page keeps, on each Focus plan in your file, the saved search it chooses from and the tasks you put in \"Not in plan\", so your other devices show the same; the plan it last showed is remembered on this device only. A task's release note is saved with the task in your file, like its notes, and goes wherever your file goes."
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      "Only opening Planner for the first time, syncing with Google Drive if you choose it (attaching and opening files there, and opening the documents of finished AI work or putting them in a backup, included), reading Claude's cloud copy from GitHub if you set it up, and the AI helper. Everything else works offline: with a folder or Google Drive too, each device keeps its own copy, opens from it, saves to it first and syncs by itself when it can. An iPhone or iPad syncs only while the app is open; install it on the Home Screen, because Safari can clear a website's copy after a week without a visit."
    ]
  },
  {
    heading: 'Who can see your tasks',
    paragraphs: [
      "Only you, and anyone who can use your device, your synced folder or your Google account. If you set up \"Claude in the cloud\", so can anyone who can open its GitHub repository: the copy there holds all your tasks and notes, so keep it private. The people who make Planner never see them.",
      "If you press \"Let Claude edit\" in Settings, Planner makes a second file beside yours, ending planner-claude.json, for Claude's changes. Claude only reads your file. Planner merges Claude's copy into yours, the most recent change winning, and saves the result to your file straight away. A change always counts as later than the one it changes, even if a device's clock was ahead when that one was saved. Claude cannot change your settings, task layouts or saved searches through its copy: it can only propose a change, kept in that copy, which Planner shows in Settings under \"Proposed changes\" and makes only when you press Accept. To stop it, delete that file.",
      "If you fill in \"Claude in the cloud\" in Settings, Planner also reads planner-cloud.json, the copy a Claude cloud session keeps, from the private GitHub repository you name, and merges it in the same way. The token you give is kept in this browser only and is sent only to GitHub. Planner never writes to that repository. To stop it, press Remove there.",
      "Other agents, such as Qwen and Gemini, get a copy of their own in the same way, ending planner-qwen.json or planner-gemini.json, made when you press \"Let Qwen edit\" or \"Let Gemini edit\". Planner merges every copy in. Your answers on their work (Approve, Send back) are written only to your own file, when you press the button, each with a short fingerprint of the exact text you answered; Planner drops any answer found in an agent's copy."
    ]
  },
  {
    heading: 'Keeping a phone and a computer in step',
    paragraphs: [
      "Your phone and your computers can share Google Drive, and two computers can also share a synced folder. When both changed the same task, the most recent change is kept. Each setting, task layout and custom field is kept the same way. If you delete a list on one and change a task in it on the other, the list comes back with that task.",
      "While Planner is open it looks at the saved file again every minute and when you come back to the page, so a change made on another device, or by Claude, shows without reloading. Press Sync at the top to look straight away. Under \"Claude's own copy\", Settings says when Claude's copy was last merged in and how many changes it brought. They are saved to your file at once, so a minute later it says \"no changes\": nothing was lost.",
      "A backup from \"Import and export\" is a spare copy you can restore on any device."
    ]
  },
  {
    heading: 'Reminders',
    paragraphs: [
      "Planner makes a calendar file, and your own calendar app shows the alert."
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      "It is optional and uses your own Gemini key from Google. Only when you press \"Suggest steps with Gemini\" does Planner send Google that task: its name, list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. If you tick \"Use the whole list\", the names and steps of the other tasks still to do in that list are sent too. \"Suggest steps\" never sends what is in your custom fields.",
      "Only when you press \"Write notes and steps with Gemini\" in a task's details does Planner send Google that same task, to write notes and steps from its name. What Gemini writes is shown first and is added only if you press \"Add these notes and steps\".",
      "Only when you press \"Draft a spec card with Gemini\" does Planner send Google that same task, to draft a spec card; it is added to the notes only if you press \"Add to the notes\".",
      "On the \"Change in bulk\" page, only when you press \"Ask Gemini\" does Planner send Google your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, and your settings, task layouts and saved searches. Attachment folders are never sent. Gemini only suggests: nothing changes until you tick the changes and press \"Make these changes\", and one Undo reverses them. A setting, task layout or saved search that Gemini suggests is only proposed: it waits in Settings under \"Proposed changes\" until you press Accept. A setting, task layout or saved search that Gemini suggests is only proposed: it waits in Settings under \"Proposed changes\" until you press Accept.",
      "The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive. When you save it you can untick \"Keep the key after this visit\": it is then used only until you close or reload the page, and kept in neither place. Every request and its answer are listed, with token counts and an estimated cost, on the AI usage page linked at the foot of every page; that list stays in this browser."
    ]
  },
  {
    heading: 'Working with Claude',
    paragraphs: [
      "Claude can use Planner's screens in your browser when you ask it to. Its only other ways in are its own copy and its cloud copy, and only if you set them up.",
      "Anything Claude adds to a task that Planner does not use is kept.",
      "Start work writes a work order on the task in your own file, with who does each role taken from the Agents page and the time it started. The task's change time moves on, so the newer task wins when Planner merges the agents' copies, and a runner on your computer picks the work order up from there, unless the task is outside the development areas you chose. The runner copies the files attached to the task into the work's folder on your computer, never into the branch, and gives the agent the task's notes, steps and those files. Planner itself starts no agent.",
      "Coding with AI is a switch saved in your own file, with its own change time, so the setting changed last wins when files are merged. Until you switch it, Planner counts it as on only when your file already has a work order. An agent's copy never carries it, so no agent can switch it for you. The development areas you tick are kept the same way: in your own file, the latest choice winning, and never in an agent's copy."
    ]
  }
]

export const HOW_SECTIONS = HOW.map((s) => s.heading)

export function HowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Planner works</h1>
      {HOW.map((section) => (
        <div key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      ))}
    </section>
  )
}
