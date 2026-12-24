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
- **day-allowance** ("Planner: allow Claude a share of its weekly limit each day"): after Claude's usage limit, a number box `Claude may use up to this much of its weekly limit today (%)` holding today's set percent, blank when none, saving through `claudeDayAllowance` on its Save button (blank saves null); under it, when set, `Today Claude may use up to <n>% of its weekly limit, as you set it, until midnight; then the default applies again.`, else `Left blank, Claude may use <n>% of its weekly limit by tonight: 14% for each day of its week, and today is day <d>, counting Wednesday, its reset day, as day 1.`

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { AGENT_CHOICES, agentsOf, buildsStopped, ladderInUse } from './agentSettings.ts'
=======
import { AGENT_CHOICES, agentsOf, buildsStopped, dayAllowance, DAY_SHARE, ladderInUse } from './agentSettings.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
const n = (v: number): string => v.toLocaleString('en-GB')

=======
const n = (v: number): string => v.toLocaleString('en-GB')

/** Today's share of Claude's weekly limit: once the weekly figure passes it the runner counts Claude as running low until
 * midnight ("Planner: allow Claude a share of its weekly limit each day"). */
function DayAllowance(props: { data: PlannerData; now: Date; onSave: (n: number | null) => boolean }): JSX.Element {
  const today = dayAllowance(props.data, props.now)
  return (
    <>
      <NumberSetting key={String(today.set) + String(today.percent)} id="claude-day-allowance" label="Claude may use up to this much of its weekly limit today (%)" value={today.set ? today.percent : undefined} blankIsNone onSave={props.onSave} />
      <p>{today.set
        ? 'Today Claude may use up to ' + String(today.percent) + '% of its weekly limit, as you set it, until midnight; then the default applies again.'
        : 'Left blank, Claude may use ' + String(today.percent) + '% of its weekly limit by tonight: ' + String(DAY_SHARE) + '% for each day of its week, and today is day ' + String(today.day) + ', counting Wednesday, its reset day, as day 1.'}</p>
    </>
  )
}

>>>>>>> REPLACE
<<<<<<< SEARCH
      <NumberSetting id="claude-usage-limit" label="Running low at this share of Claude's limit (%)" value={s.claudeUsageLimit} blankIsNone onSave={(n) => actions.claudeUsageLimit(n)} />

=======
      <NumberSetting id="claude-usage-limit" label="Running low at this share of Claude's limit (%)" value={s.claudeUsageLimit} blankIsNone onSave={(n) => actions.claudeUsageLimit(n)} />
      <DayAllowance data={data} now={now ?? new Date()} onSave={(n) => actions.claudeDayAllowance(n)} />

>>>>>>> REPLACE
```
