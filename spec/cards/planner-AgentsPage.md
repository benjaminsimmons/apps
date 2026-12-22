# planner AgentsPage.tsx

**File:** `src/planner/AgentsPage.tsx`
**Tests:** `tests/planner-AgentsPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/agentActions.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`, `src/planner/codingSetting.ts`, `src/shared/router.ts`

## Purpose
The Agents page ("Planner: an Agents page with who does each role, and a Claude running low switch"): who does each role on a task's work, the Claude running low switch and its monthly cap, Pause and the waiting limit. Every control is labelled and works by click or keyboard alone.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { AgentActions } from './agentActions.ts'
export interface AgentsPageProps { data: PlannerData; now: Date; actions: AgentActions }
export function AgentsPage(props: AgentsPageProps): JSX.Element
```

## Rules
- **roles**: a table with one row per role, headed by its `ROLE_NAMES` name: a select labelled `First choice for <name>` offering `AGENT_CHOICES` and any other agent on the ladder, and the ladder in use (`ladderInUse`) written `Qwen, then Claude`. Choosing an agent calls `setRoleAgents(role, [agent, ...the rest in order])`.
- **running-low**: a checkbox labelled `Claude running low: fixing and card writing go to Gemini first` calls `claudeRunningLow`. The page says this month's Claude tokens and the cap, says Claude counts as running low when the cap is reached with the switch off, and has a number box `Monthly cap on Claude tokens` whose own Save button saves it (blank is none, `null`).
- **pause**: a `role="status"` line says `buildsStopped`, or `New work starts as usual.`; a button `Pause all new work`, or `Resume` while paused (`aria-pressed`), calls `pauseWork` with the opposite.
- **numbers**: a number box `Stop new builds when this many items wait on you` saves only on its Save button, as does the cap; the Save buttons are named `Save: <label>`.

- **coding-off** ("Planner: a setting that turns on coding with AI"): while `codingOn(data)` (from `./codingSetting.ts`) is false the page is only its section and `h1` "Agents" and the paragraph "Coding with AI is off. Turn it on in Settings to choose which AI agent does each part of a task's work.", with Settings a link to `routeHash({ app: 'planner', view: 'settings' })` (from `../shared/router.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { agentName, ROLE_NAMES } from './workText.ts'

=======
import { agentName, ROLE_NAMES } from './workText.ts'
import { codingOn } from './codingSetting.ts'
import { routeHash } from '../shared/router.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH

/** Who does each role on a task's work, the Claude running low switch and its monthly cap, Pause and the waiting limit
=======

/** The page while Coding with AI is off: where to turn it on ("Planner: a setting that turns on coding with AI"). */
function CodingOff(): JSX.Element {
  return (
    <section className="agents-page" aria-labelledby="view-title">
      <h1 id="view-title">Agents</h1>
      <p>Coding with AI is off. Turn it on in <a href={routeHash({ app: 'planner', view: 'settings' })}>Settings</a> to choose which AI agent does each part of a task's work.</p>
    </section>
  )
}

/** Who does each role on a task's work, the Claude running low switch and its monthly cap, Pause and the waiting limit
>>>>>>> REPLACE
<<<<<<< SEARCH
export function AgentsPage({ data, now, actions }: AgentsPageProps): JSX.Element {
  const s = agentsOf(data)
=======
export function AgentsPage({ data, now, actions }: AgentsPageProps): JSX.Element {
  if (!codingOn(data)) return <CodingOff />
  const s = agentsOf(data)
>>>>>>> REPLACE
```
