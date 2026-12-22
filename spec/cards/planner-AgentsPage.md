# planner AgentsPage.tsx

**File:** `src/planner/AgentsPage.tsx`
**Tests:** `tests/planner-AgentsPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/agentActions.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`, `src/planner/codingSetting.ts`, `src/shared/router.ts`

## Purpose
The Agents page ("Planner: an Agents page with who does each role, and a Claude running low switch"): who does each role on a task's work, the Claude running low switch and Claude's usage limit, Pause and the waiting limit. Every control is labelled and works by click or keyboard alone.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { AgentActions } from './agentActions.ts'
export interface AgentsPageProps { data: PlannerData; actions: AgentActions }
export function AgentsPage(props: AgentsPageProps): JSX.Element
```

## Rules
- **roles**: a table with one row per role, headed by its `ROLE_NAMES` name: a select labelled `First choice for <name>` offering `AGENT_CHOICES` and any other agent on the ladder, and the ladder in use (`ladderInUse`) written `Qwen, then Claude`. Choosing an agent calls `setRoleAgents(role, [agent, ...the rest in order])`.
- **running-low** ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"): a checkbox labelled `Claude running low: every role Claude would take first goes to Gemini first` calls `claudeRunningLow`. Then the paragraph "The runner also counts Claude as running low while either of Claude's 5-hour and weekly limits is nearly used up: at 80% unless you set another share here. It reads that use from each Claude run, at no token cost. Planner cannot see that use, so the switch above stays as you set it.", and a number box `Running low at this share of Claude's limit (%)`, id `claude-usage-limit`, whose own Save button calls `claudeUsageLimit` (blank is the runner's 80%, `null`). The tried-in-order column is `ladderInUse(data, role)`.
- **pause**: a `role="status"` line says `buildsStopped`, or `New work starts as usual.`; a button `Pause all new work`, or `Resume` while paused (`aria-pressed`), calls `pauseWork` with the opposite.
- **numbers**: a number box `Stop new builds when this many items wait on you` saves only on its Save button, as does the usage limit; the Save buttons are named `Save: <label>`.

- **coding-off** ("Planner: a setting that turns on coding with AI"): while `codingOn(data)` (from `./codingSetting.ts`) is false the page is only its section and `h1` "Agents" and the paragraph "Coding with AI is off. Turn it on in Settings to choose which AI agent does each part of a task's work.", with Settings a link to `routeHash({ app: 'planner', view: 'settings' })` (from `../shared/router.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { AGENT_CHOICES, agentsOf, buildsStopped, claudeLow, claudeTokensThisMonth, ladderInUse } from './agentSettings.ts'
=======
import { AGENT_CHOICES, agentsOf, buildsStopped, ladderInUse } from './agentSettings.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  data: PlannerData
  now: Date
  actions: AgentActions
=======
  data: PlannerData
  actions: AgentActions
>>>>>>> REPLACE
<<<<<<< SEARCH
/** Who does each role on a task's work, the Claude running low switch and its monthly cap, Pause and the waiting limit
=======
/** Who does each role on a task's work, the Claude running low switch and Claude's usage limit, Pause and the waiting limit
>>>>>>> REPLACE
<<<<<<< SEARCH
export function AgentsPage({ data, now, actions }: AgentsPageProps): JSX.Element {
=======
export function AgentsPage({ data, actions }: AgentsPageProps): JSX.Element {
>>>>>>> REPLACE
<<<<<<< SEARCH
  const stopped = buildsStopped(data)
  const low = claudeLow(data, now)
  const tokens = claudeTokensThisMonth(data, now)
  const first = (role: Role, agent: AgentName): void => { actions.setRoleAgents(role, [agent, ...s.roles[role].filter((a) => a !== agent)]) }
=======
  const stopped = buildsStopped(data)
  const first = (role: Role, agent: AgentName): void => { actions.setRoleAgents(role, [agent, ...s.roles[role].filter((a) => a !== agent)]) }
>>>>>>> REPLACE
<<<<<<< SEARCH
              <td>{inOrder(ladderInUse(data, role, now))}</td>
=======
              <td>{inOrder(ladderInUse(data, role))}</td>
>>>>>>> REPLACE
<<<<<<< SEARCH
          <input type="checkbox" checked={s.claudeRunningLow} onChange={(e) => { actions.claudeRunningLow(e.target.checked) }} /> Claude running low: fixing and card writing go to Gemini first
=======
          <input type="checkbox" checked={s.claudeRunningLow} onChange={(e) => { actions.claudeRunningLow(e.target.checked) }} /> Claude running low: every role Claude would take first goes to Gemini first
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>This month: {tokens} Claude tokens{s.claudeMonthlyCap === undefined ? ', and no monthly cap is set.' : ' of a cap of ' + s.claudeMonthlyCap + '.'}</p>
      {low && !s.claudeRunningLow && <p>Claude counts as running low: this month's Claude tokens have reached the cap.</p>}
      <NumberSetting id="claude-cap" label="Monthly cap on Claude tokens" value={s.claudeMonthlyCap} blankIsNone onSave={(n) => actions.claudeMonthlyCap(n)} />
=======
      <p>The runner also counts Claude as running low while either of Claude's 5-hour and weekly limits is nearly used up: at 80% unless you set another share here. It reads that use from each Claude run, at no token cost. Planner cannot see that use, so the switch above stays as you set it.</p>
      <NumberSetting id="claude-usage-limit" label="Running low at this share of Claude's limit (%)" value={s.claudeUsageLimit} blankIsNone onSave={(n) => actions.claudeUsageLimit(n)} />
>>>>>>> REPLACE
```
