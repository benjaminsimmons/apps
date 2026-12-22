# planner AgentsPage.tsx

**File:** `src/planner/AgentsPage.tsx`
**Tests:** `tests/planner-AgentsPage.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/agentActions.ts`, `src/planner/workTypes.ts`, `src/planner/agentSettings.ts`, `src/planner/workShape.ts`, `src/planner/workText.ts`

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

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { AgentActions } from './agentActions.ts'
import type { AgentName, Role } from './workTypes.ts'
import { AGENT_CHOICES, agentsOf, buildsStopped, claudeLow, claudeTokensThisMonth, ladderInUse } from './agentSettings.ts'
import { ROLES } from './workShape.ts'
import { agentName, ROLE_NAMES } from './workText.ts'

export interface AgentsPageProps {
  data: PlannerData
  now: Date
  actions: AgentActions
}

const inOrder = (agents: AgentName[]): string => agents.map(agentName).join(', then ')

/** A number box with its own Save button, so a half-typed number is never saved. */
function NumberSetting(props: { id: string; label: string; value: number | undefined; blankIsNone?: boolean; onSave: (n: number | null) => boolean }): JSX.Element {
  const [text, setText] = useState(props.value === undefined ? '' : String(props.value))
  const save = (): void => { props.onSave(text.trim() === '' && props.blankIsNone === true ? null : Number(text)) }
  return (
    <p>
      <label htmlFor={props.id}>{props.label}</label>{' '}
      <input id={props.id} type="number" min="1" value={text} onChange={(e) => { setText(e.target.value) }} />{' '}
      <button type="button" onClick={save}>Save: {props.label}</button>
    </p>
  )
}

/** Who does each role on a task's work, the Claude running low switch and its monthly cap, Pause and the waiting limit
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
export function AgentsPage({ data, now, actions }: AgentsPageProps): JSX.Element {
  const s = agentsOf(data)
  const stopped = buildsStopped(data)
  const low = claudeLow(data, now)
  const tokens = claudeTokensThisMonth(data, now)
  const first = (role: Role, agent: AgentName): void => { actions.setRoleAgents(role, [agent, ...s.roles[role].filter((a) => a !== agent)]) }
  return (
    <section className="agents-page" aria-labelledby="view-title">
      <h1 id="view-title">Agents</h1>
      <p className="subtitle">Who does each part of a task's work. The runners read these settings from your file; swapping an agent here needs no change to any code.</p>
      <p role="status">{stopped === '' ? 'New work starts as usual.' : stopped}</p>
      <p>
        <button type="button" aria-pressed={s.paused} onClick={() => { actions.pauseWork(!s.paused) }}>{s.paused ? 'Resume' : 'Pause all new work'}</button>
      </p>

      <h2>Who does each role</h2>
      <p>Each role is tried in order: when one agent hands a role on, the next takes it. The first choice can be changed; the rest keep their order.</p>
      <table>
        <thead><tr><th scope="col">Role</th><th scope="col">First choice</th><th scope="col">Tried in order now</th></tr></thead>
        <tbody>
          {ROLES.map((role) => (
            <tr key={role}>
              <th scope="row">{ROLE_NAMES[role]}</th>
              <td>
                <select aria-label={'First choice for ' + ROLE_NAMES[role]} value={s.roles[role][0]} onChange={(e) => { first(role, e.target.value) }}>
                  {[...new Set([...AGENT_CHOICES, ...s.roles[role]])].map((a) => <option key={a} value={a}>{agentName(a)}</option>)}
                </select>
              </td>
              <td>{inOrder(ladderInUse(data, role, now))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Claude running low</h2>
      <p>
        <label>
          <input type="checkbox" checked={s.claudeRunningLow} onChange={(e) => { actions.claudeRunningLow(e.target.checked) }} /> Claude running low: fixing and card writing go to Gemini first
        </label>
      </p>
      <p>This month: {tokens} Claude tokens{s.claudeMonthlyCap === undefined ? ', and no monthly cap is set.' : ' of a cap of ' + s.claudeMonthlyCap + '.'}</p>
      {low && !s.claudeRunningLow && <p>Claude counts as running low: this month's Claude tokens have reached the cap.</p>}
      <NumberSetting id="claude-cap" label="Monthly cap on Claude tokens" value={s.claudeMonthlyCap} blankIsNone onSave={(n) => actions.claudeMonthlyCap(n)} />

      <h2>Waiting on you</h2>
      <NumberSetting id="waiting-limit" label="Stop new builds when this many items wait on you" value={s.waitingLimit} onSave={(n) => n !== null && actions.waitingLimit(n)} />
    </section>
  )
}
```
