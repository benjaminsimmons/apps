# planner AgentsPage.tsx

**File:** `src/planner/AgentsPage.tsx`
**Tests:** `tests/planner-AgentsPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/agentActions.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`, `src/planner/codingSetting.ts`, `src/shared/router.ts`, `src/planner/scoreboard.ts`

## Purpose
The Agents page ("Planner: an Agents page with who does each role, and a Claude running low switch"): who does each role on a task's work, the Claude running low switch and Claude's usage limit, Pause and the waiting limit. Every control is labelled and works by click or keyboard alone.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { AgentActions } from './agentActions.ts'
export interface AgentsPageProps { data: PlannerData; actions: AgentActions; now?: Date }
export function AgentsPage(props: AgentsPageProps): JSX.Element
```

## Rules
- **roles**: a table with one row per role, headed by its `ROLE_NAMES` name: a select labelled `First choice for <name>` offering `AGENT_CHOICES` and any other agent on the ladder, and the ladder in use (`ladderInUse`) written `Qwen, then Claude`. Choosing an agent calls `setRoleAgents(role, [agent, ...the rest in order])`.
- **running-low** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): a checkbox labelled `Claude running low: every role Claude would take first goes to Gemini first` calls `claudeRunningLow`. Then the paragraph "The runner also counts Claude as running low while either of Claude's 5-hour and weekly limits is nearly used up: at 80% unless you set another share here. It reads that use from each Claude run, at no token cost. Planner cannot see that use, so the switch above stays as you set it.", and a number box `Running low at this share of Claude's limit (%)`, id `claude-usage-limit`, whose own Save button calls `claudeUsageLimit` (blank is the runner's 80%, `null`). The tried-in-order column is `ladderInUse(data, role)`.
- **pause**: a `role="status"` line says `buildsStopped`, or `New work starts as usual.`; a button `Pause all new work`, or `Resume` while paused (`aria-pressed`), calls `pauseWork` with the opposite.
- **numbers**: a number box `Stop new builds when this many items wait on you` saves only on its Save button, as does the usage limit; the Save buttons are named `Save: <label>`.

- **scoreboard** ("Planner: an agent scoreboard and monthly cost per role from the runners' logs"): after Waiting on you, `<h2>This month's scoreboard</h2>`, a line saying the figures come from the work orders' steps, then a table labelled `This month by agent and role` with columns Agent, Role, Passes, Tries and Tokens, one row per `scoreboard(data, now)` row (now when `now` is left out), names by `agentName` and `ROLE_NAMES`, numbers in en-GB; with no rows, `No steps have run this month.` instead.
- **coding-off** ("Planner: a setting that turns on coding with AI"): while `codingOn(data)` (from `./codingSetting.ts`) is false the page is only its section and `h1` "Agents" and the paragraph "Coding with AI is off. Turn it on in Settings to choose which AI agent does each part of a task's work.", with Settings a link to `routeHash({ app: 'planner', view: 'settings' })` (from `../shared/router.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { routeHash } from '../shared/router.ts'

=======
import { routeHash } from '../shared/router.ts'
import { scoreboard } from './scoreboard.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
  actions: AgentActions
}
=======
  actions: AgentActions
  /** The time the scoreboard's month is taken from; now when left out. */
  now?: Date
}
>>>>>>> REPLACE
<<<<<<< SEARCH
const inOrder = (agents: AgentName[]): string => agents.map(agentName).join(', then ')

=======
const inOrder = (agents: AgentName[]): string => agents.map(agentName).join(', then ')

const n = (v: number): string => v.toLocaleString('en-GB')

/** This month's passes, tries and tokens per agent and role ("Planner: an agent scoreboard and monthly cost per role from the runners' logs"). */
function Scoreboard(props: { data: PlannerData; now: Date }): JSX.Element {
  const rows = scoreboard(props.data, props.now)
  if (rows.length === 0) return <p>No steps have run this month.</p>
  return (
    <table className="agent-scoreboard" aria-label="This month by agent and role">
      <thead><tr><th>Agent</th><th>Role</th><th>Passes</th><th>Tries</th><th>Tokens</th></tr></thead>
      <tbody>{rows.map((r) => <tr key={r.role + r.agent}><td>{agentName(r.agent)}</td><td>{ROLE_NAMES[r.role]}</td><td>{n(r.passes)}</td><td>{n(r.tries)}</td><td>{n(r.tokens)}</td></tr>)}</tbody>
    </table>
  )
}

>>>>>>> REPLACE
<<<<<<< SEARCH
export function AgentsPage({ data, actions }: AgentsPageProps): JSX.Element {
=======
export function AgentsPage({ data, actions, now }: AgentsPageProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
      <NumberSetting id="waiting-limit" label="Stop new builds when this many items wait on you" value={s.waitingLimit} onSave={(n) => n !== null && actions.waitingLimit(n)} />
    </section>
=======
      <NumberSetting id="waiting-limit" label="Stop new builds when this many items wait on you" value={s.waitingLimit} onSave={(n) => n !== null && actions.waitingLimit(n)} />

      <h2>This month's scoreboard</h2>
      <p>Each agent's passes, tries and tokens this month in each role, from the work orders' steps.</p>
      <Scoreboard data={data} now={now ?? new Date()} />
    </section>
>>>>>>> REPLACE
```
