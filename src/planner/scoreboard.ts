/** The agent scoreboard on the Agents page: per agent and role, this month's passes, tries and tokens, worked out from
 * the work orders' steps, the same records the runner log holds ("Planner: an agent scoreboard and monthly cost per
 * role from the runners' logs"). */
import type { PlannerData } from './types.ts'
import type { AgentName, Role } from './workTypes.ts'
import { ROLES } from './workShape.ts'

export interface ScoreRow {
  role: Role
  agent: AgentName
  /** Steps that passed. */
  passes: number
  /** Attempts across every step, each step counting at least one. */
  tries: number
  /** Claude, Gemini and Qwen tokens the steps recorded. */
  tokens: number
}

const month = (d: Date): string => String(d.getFullYear()) + '-' + String(d.getMonth() + 1)

/** One row per agent and role with a step this month (local time), in role order, then by agent; deleted tasks left out. */
export function scoreboard(data: PlannerData, now: Date): ScoreRow[] {
  const rows = new Map<string, ScoreRow>()
  for (const task of data.tasks) {
    if (task.deleted === true || task.work === undefined) continue
    for (const s of task.work.steps) {
      const at = new Date(s.at)
      if (Number.isNaN(at.getTime()) || month(at) !== month(now)) continue
      const key = s.role + ' ' + s.agent
      const row = rows.get(key) ?? { role: s.role, agent: s.agent, passes: 0, tries: 0, tokens: 0 }
      row.passes += s.result === 'passed' ? 1 : 0
      row.tries += Math.max(1, s.attempts)
      row.tokens += (s.claudeTokens ?? 0) + (s.geminiTokens ?? 0) + (s.qwenTokens ?? 0)
      rows.set(key, row)
    }
  }
  return [...rows.values()].sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role) || a.agent.localeCompare(b.agent))
}
