import type { Change } from './usePlanner.ts'
import type { AgentName, Role } from './workTypes.ts'
import { setAgents } from './agentSettings.ts'
import { setCoding } from './codingSetting.ts'

export interface AgentActions {
  /** Sets the agents for a role, in the order they are tried ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
  setRoleAgents(role: Role, agents: AgentName[]): boolean
  /** Switches Claude running low on or off. */
  claudeRunningLow(on: boolean): boolean
  /** Pauses all new work, or lets it start again. */
  pauseWork(on: boolean): boolean
  /** Sets how many items may wait on Ben before new builds stop. */
  waitingLimit(limit: number): boolean
  /** Sets the monthly cap on Claude tokens; null for none. */
  claudeMonthlyCap(cap: number | null): boolean
  /** Switches Coding with AI on or off ("Planner: a setting that turns on coding with AI"). */
  codingWithAi(on: boolean): boolean
}

/** The Agents page's actions. Each runs one change and says whether it was made. */
export function agentActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): AgentActions {
  return {
    setRoleAgents(role, agents) {
      return run((data, now) => setAgents(data, { roles: { [role]: [...new Set(agents)] } as never }, now))
    },
    claudeRunningLow(on) {
      return run((data, now) => setAgents(data, { claudeRunningLow: on }, now))
    },
    pauseWork(on) {
      return run((data, now) => setAgents(data, { paused: on }, now))
    },
    waitingLimit(limit) {
      return run((data, now) => setAgents(data, { waitingLimit: limit }, now))
    },
    claudeMonthlyCap(cap) {
      return run((data, now) => setAgents(data, { claudeMonthlyCap: cap ?? undefined }, now))
    },
    codingWithAi(on) {
      return run((data, now) => setCoding(data, on, now))
    },
  }
}
