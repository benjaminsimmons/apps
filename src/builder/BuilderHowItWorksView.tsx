import type { JSX } from 'react'

const GUIDE: { heading: string; paragraphs: string[] }[] = [
  { heading: "Where your tasks are kept", paragraphs: [
    "In Planner's own file: App Builder has none. It opens, saves and merges that file as Planner does, so both apps can be open at once, on one device or several, and the most recent change to a task or a setting wins. Where the file is kept (this browser, a folder or Google Drive) is one choice for all the apps. Planner's How it works page explains that, and the copies that Claude and other agents keep.",
    "The Sprints page keeps, on each sprint in your file, the saved search it chooses from and the tasks you put in \"Not in sprint\", so your other devices show the same; the sprint it last showed is remembered on this device only.",
  ] },
  { heading: "Work orders", paragraphs: [
    "Start work writes a work order on the task in your own file, with who does each role taken from the Agents page and the time it started. The task's change time moves on, so the newer task wins when Planner merges the agents' copies, and a runner on your computer picks the work order up from there, unless the task is outside the development areas you chose. The runner copies the files attached to the task into the work's folder on your computer, never into the branch, and gives the agent the task's notes, steps and those files. App Builder itself starts no agent. Taking a task out of the queue, or putting it back, is saved on its work order with the time you pressed it; the latest press wins, even when an agent saves the task at the same moment.",
    "Coding with AI is a switch saved in your own file, with its own change time, so the setting changed last wins when files are merged. Until you switch it, App Builder and Planner count it as on only when your file already has a work order. An agent's copy never carries it, so no agent can switch it for you. The development areas you tick are kept the same way: in your own file, the latest choice winning, and never in an agent's copy.",
    "Your answers on the agents' work (Approve, Send back) are written only to your own file, when you press the button, each with a short fingerprint of the exact text you answered. An answer found in an agent's copy is dropped.",
    "When no agent is left for a task's next step, the runner says so on the work order. Try again saves the time you pressed it there, in your own file, and the runner counts only the tries after it, so every agent starts afresh; a build after that is also given the task's notes as they are now.",
  ] },
  { heading: "What is sent, and where", paragraphs: [
    "Only when you press \"Check this task is ready with Gemini\" is that task sent to Google with its attached files: its name, list, notes, \"Done when\", due date, priority, Focus plan and its goal, size and steps. Only when you press \"Draft a spec card with Gemini\" does App Builder send Google that same task, without its files, to draft a spec card; it is added to the notes only if you press \"Add to the notes\".",
    "\"Review the branch with Gemini\" reads what the branch changes from the public GitHub repository, with no sign-in, and sends it to Google with the task's title, notes and \"Done when\".",
    "\"Post as a GitHub issue\" sends GitHub the work order with the task's notes, spec cards and your decisions, using a token you paste for that one post. The token is never saved. Anyone who can read the repository's issues can read it.",
    "The Gemini key is the one you saved for all the apps. The agents that build a task run on your computer or in Claude's cloud, not in this app. Gemini tries each build in a browser there, which holds only made-up tasks and can open nothing but that build; the pages it sees go to Google, and its screenshots go to your Google Drive.",
  ] },
  { heading: "What needs the internet", paragraphs: [
    "The same things as in Planner, and the Gemini buttons and GitHub. Everything else works offline, and syncs when the connection is back; the runner sees your answers once they have synced.",
  ] },
]

export function BuilderHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How App Builder works</h1>
      {GUIDE.map((s) => <div key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>)}
    </section>
  )
}
