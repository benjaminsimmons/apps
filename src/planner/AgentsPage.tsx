import { useState, type JSX } from 'react'
import type { PlannerData } from './types.ts'
import type { AgentActions } from './agentActions.ts'
import type { AgentName, Role } from './workTypes.ts'
import { AGENT_CHOICES, agentsOf, buildsStopped, canDo, dayAllowance, DAY_SHARE, ladderInUse } from './agentSettings.ts'
import { ROLES } from './workShape.ts'
import { agentName, ROLE_NAMES } from './workText.ts'
import { codingOn } from './codingSetting.ts'
import { routeHash } from '../shared/router.ts'
import { scoreboard } from './scoreboard.ts'

export interface AgentsPageProps {
  data: PlannerData
  actions: AgentActions
  /** The time the scoreboard's month is taken from; now when left out. */
  now?: Date
}

const inOrder = (agents: AgentName[]): string => agents.map(agentName).join(', then ')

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

/** The page while Coding with AI is off: where to turn it on ("Planner: a setting that turns on coding with AI"). */
function CodingOff(): JSX.Element {
  return (
    <section className="agents-page" aria-labelledby="view-title">
      <h1 id="view-title">Agents</h1>
      <p>Coding with AI is off. Turn it on in <a href={routeHash({ app: 'planner', view: 'settings' })}>Settings</a> to choose which AI agent does each part of a task's work.</p>
    </section>
  )
}

/** Who does each role on a task's work, the Claude running low switch and Claude's usage limit, Pause and the waiting limit
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
export function AgentsPage({ data, actions, now }: AgentsPageProps): JSX.Element {
  if (!codingOn(data)) return <CodingOff />
  const s = agentsOf(data)
  const stopped = buildsStopped(data)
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
      <p>Each role is tried in order: when one agent hands a role on, the next takes it. The first choice can be changed; the rest keep their order. Gemini cannot change files, so it never types or fixes the code.</p>
      <table>
        <thead><tr><th scope="col">Role</th><th scope="col">First choice</th><th scope="col">Tried in order now</th></tr></thead>
        <tbody>
          {ROLES.map((role) => (
            <tr key={role}>
              <th scope="row">{ROLE_NAMES[role]}</th>
              <td>
                <select aria-label={'First choice for ' + ROLE_NAMES[role]} value={s.roles[role][0]} onChange={(e) => { first(role, e.target.value) }}>
                  {[...new Set([...AGENT_CHOICES.filter((a) => canDo(a, role)), ...s.roles[role]])].map((a) => <option key={a} value={a}>{agentName(a)}</option>)}
                </select>
              </td>
              <td>{inOrder(ladderInUse(data, role))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>Claude running low</h2>
      <p>
        <label>
          <input type="checkbox" checked={s.claudeRunningLow} onChange={(e) => { actions.claudeRunningLow(e.target.checked) }} /> Claude running low: every role Claude would take first goes to Gemini first
        </label>
      </p>
      <p>Typing and fixing the code wait for Claude instead, unless another agent can do them, and the task's work order says so.</p>
      <p>The runner also counts Claude as running low while either of Claude's 5-hour and weekly limits is nearly used up: at 80% unless you set another share here. It reads that use from each Claude run, at no token cost. Planner cannot see that use, so the switch above stays as you set it.</p>
      <NumberSetting id="claude-usage-limit" label="Running low at this share of Claude's limit (%)" value={s.claudeUsageLimit} blankIsNone onSave={(n) => actions.claudeUsageLimit(n)} />
      <DayAllowance data={data} now={now ?? new Date()} onSave={(n) => actions.claudeDayAllowance(n)} />

      <h2>Waiting on you</h2>
      <NumberSetting id="waiting-limit" label="Stop new builds when this many items wait on you" value={s.waitingLimit} onSave={(n) => n !== null && actions.waitingLimit(n)} />

      <h2>This month's scoreboard</h2>
      <p>Each agent's passes, tries and tokens this month in each role, from the work orders' steps.</p>
      <Scoreboard data={data} now={now ?? new Date()} />
    </section>
  )
}
