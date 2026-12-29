import type { JSX } from 'react'

const GUIDE: { heading: string; paragraphs: string[] }[] = [
  { heading: "Getting started", paragraphs: [
    "App Builder is for building software with AI agents. It shows the same tasks as Planner, from the same file: a change in one shows in the other. If you only want lists, use Planner and leave this app alone.",
    "Start work, the work to approve, Agents, the readiness check and the branch review need Coding with AI on. It is off unless you switch it on in Settings, or your file already has a work order.",
    "While it is on, tick the \"Development areas\" in Settings whose tasks are software work: Start work then shows only on tasks in those areas, and the runner leaves work orders on other tasks alone, so a sprint can hold personal tasks too. Until you untick one, every area counts. With the planning extras on, the menu shows the lists in the areas you ticked, and folds the lists of other areas under \"Other lists\". Areas and the planning extras are set up in Planner's Settings.",
    "A task goes through these stages: press \"Start work\" on it, approve the cards or brief if you are asked to, try the build on the test site, then approve it or send it back. Builds you approve wait for one release to main.",
  ] },
  { heading: "Tasks, lists and search", paragraphs: [
    "Lists, task details, the search box, Advanced search and Focus plans work as they do in Planner; Planner's Guide explains them. My Day, Important, Planned, Import and export, and Change in bulk are in Planner: press \"Planner\" in the menu.",
    "With your own Gemini key in Settings, a task in a development area has \"Check this task is ready with Gemini\" in its details. Gemini reads the task and its attached files and lists what is unclear; press \"Add the questions to the notes\" to keep them. On other tasks, \"Draft a spec card with Gemini\" drafts a card in the shape the apps' cards use; press \"Add to the notes\" to put it at the end of the task's notes under \"## Spec card\", or \"Discard\".",
  ] },
  { heading: "Start work", paragraphs: [
    "Agents such as Claude, Qwen and Gemini can work on a task together. To set them to work on an open task in a development area, press \"Start work\" in its details; on a Focus plan, \"Start work on\" starts every such task in the plan that has no work order yet. Either writes a work order to your file, with who does each role from the Agents page, and the runner on your computer picks it up. The runner gives the agents the task's notes, its steps and the files attached to it.",
    "The work order shows under \"Work order\" in the task's details: its stage, who does each role, each step taken, its checks and what it has cost. App Builder works the stage out from your answers; no agent can set it. Planner shows the stage too.",
    "Each agent keeps its own copy of your file: press \"Let Qwen edit\" or \"Let Gemini edit\" in Settings here to make one, or \"Let Claude edit\" in Planner's Settings. Your answers stay in your own file, and an agent's copy can never hold one.",
    "A day after a task is finished, the text of its plans, briefs, cards and reviews moves to a file of its own beside your Planner file, one for each task, so the apps stay quick: open them from \"Documents\" in the task's work order, with the internet on if you use Google Drive. Mark the task as not done and the text comes back within about a minute, while App Builder or Planner is open and connected; the agents wait for it. Nothing moves while your tasks are kept in this browser only.",
  ] },
  { heading: "Waiting for you", paragraphs: [
    "When a build is on the test site for you to try, or the cards or brief for one wait for your answer, they show under \"Work to approve\" on \"Waiting for you\", where App Builder opens, each with a short summary and what the reviewer suggests. A brief is one page saying what to build, with its cases under Done when; Waiting for you says how many cases it covers. Until a reviewed build is on the test site, its \"Work order\" says so, and says why if it could not be put there. Press \"Review\" to open its page: the summary, steps to try it, and what to check before you answer, each with a \"Comment\" button. The checks, the screenshots, what was built and the full review are folded away: press one to open it. In the full review, and in cards, every line has a \"Comment\" button. A document's choices show with the answer that applies if you say nothing. Press \"Approve\", or \"Send back\" and say what should change; \"Approve\" is off while you type a comment. Your answer is tied to the exact text: if the text changes, or a corrected version comes in, it needs your answer again.",
    "\"Release to main\", below, lists the approved builds that are on the test site but not yet on the main one. Press \"Approve the release to main\" to release them all together; the runner does it on its next pass. While a build waits for your answer or is being fixed, it holds the release, and the page says which.",
    "To be told when something new is waiting, press \"Notify me when something new is waiting\". It works while Planner or App Builder is open, and either tells you about both. Tasks whose \"Waiting for you\" was set by hand or by Claude are listed on that page in Planner, and a link here says how many.",
  ] },
  { heading: "Plan and review a sprint", paragraphs: [
    "A sprint is a Focus plan. Switch on the planning extras in Planner's Settings, then start a plan from \"Focus plans\" in the menu here or in Planner.",
    "To plan several tasks at once, press \"Sprint planning\" at the top of the menu: it shows each open plan with its tasks, and you can drag tasks onto a plan from a list or from search results (the grid too), drag one onto \"Drop a task here to take it off its plan\", or press its \"Take off\" button. Press \"Sprint planning\" again to see your lists. To plan with taps alone, such as on a phone, press \"Plan a sprint\" on a Focus plan or at the top of Sprint planning, which opens the plan you were last on. Choose the plan and a saved search to choose from, then press \"In plan\" or \"Not in plan\" on each task under \"Not decided\"; each task has buttons to move it between the three, and each choice is saved at once. A task already in another plan says so, and \"In plan\" moves it. To make a saved search, use Advanced search.",
    "Each Focus plan has a sprint review, ready to read out when its work is over. Press a plan's name under \"Finished plans\", or \"Sprint review so far\" on a plan you have not finished. It lists what was done, earliest first, with each task's release note, and what carried over: the tasks still to do when you pressed \"Finish this plan\", which left the plan then. To write a task's release note, press \"Write a release note\" under it on the review, type a sentence on what changed for the people who use it, and press \"Save release note\". A plan finished before Planner noted what carried over shows no carried-over tasks.",
  ] },
  { heading: "Agents", paragraphs: [
    "\"Agents\" in the menu says who does each role on a task's work, each tried in order, and lets you choose another first choice for any role. Switch on \"Claude running low\" when Claude is running out, and every role Claude would take first goes to Gemini first, except typing and fixing the code: Gemini cannot change files, so those wait for Claude and the task's work order says so. The runner does the same by itself while Claude's 5-hour or weekly limit is nearly used up, at 80% unless you set another share. \"Pause all new work\" stops the agents starting anything new until you press Resume, and no new build starts while as many items wait on you as the waiting limit says.",
  ] },
  { heading: "Branches and GitHub", paragraphs: [
    "Name the GitHub or Azure DevOps repository under \"Code links\" in Settings, and each of a task's \"Spec cards\" and its \"Branch\" becomes a link that opens it. Those two fields show with the planning extras on.",
    "A task with a branch has \"Review the branch with Gemini\" in its details, once your Gemini key and the repository are set in Settings. App Builder reads what the branch changes from the public GitHub repository, with no sign-in, and sends it to Gemini with the task's title, notes and \"Done when\". Gemini's findings are saved on the task: as the next build review when it has a work order, otherwise at the end of its notes.",
    "A task with a work order also has \"Post for a runner that cannot reach Drive\" in its details, when the repository in Settings is on GitHub. \"Open it as a new GitHub issue\" opens GitHub with the issue filled in, for you to submit; or paste a GitHub token that can write issues and press \"Post as a GitHub issue\". The token is used for that one post and never saved. The issue holds the work order with the task's notes, spec cards and your decisions, for a runner such as Claude in the cloud.",
  ] },
]

export function BuilderGuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">App Builder user guide</h1>
      {GUIDE.map((s) => <div key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>)}
    </section>
  )
}
