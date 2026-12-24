import type { Change } from './usePlanner.ts'
import type { AgentName, Role } from './workTypes.ts'
import { localDate, setAgents } from './agentSettings.ts'
import { setCoding, setDevAreas } from './codingSetting.ts'

export interface AgentActions {
  /** Sets the agents for a role, in the order they are tried ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
  setRoleAgents(role: Role, agents: AgentName[]): boolean
  /** Switches Claude running low on or off. */
  claudeRunningLow(on: boolean): boolean
  /** Pauses all new work, or lets it start again. */
  pauseWork(on: boolean): boolean
  /** Sets how many items may wait on Ben before new builds stop. */
  waitingLimit(limit: number): boolean
  /** Sets the share of Claude's 5-hour or weekly limit at which the runner counts Claude as running low; null for its 80%. */
  claudeUsageLimit(percent: number | null): boolean
  /** Sets how much of Claude's weekly limit Claude may use by tonight, for today only; null for the default
   * ("Planner: allow Claude a share of its weekly limit each day"). */
  claudeDayAllowance(percent: number | null): boolean
  /** Approves releasing integration to main once ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  approveMainRelease(): boolean
  /** Switches Coding with AI on or off ("Planner: a setting that turns on coding with AI"). */
  codingWithAi(on: boolean): boolean
  /** Chooses the development areas ("Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner"). */
  devAreas(areaIds: string[]): boolean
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
    claudeUsageLimit(percent) {
      return run((data, now) => setAgents(data, { claudeUsageLimit: percent ?? undefined }, now))
    },
    claudeDayAllowance(percent) {
      return run((data, now) => setAgents(data, { claudeDayAllowance: percent === null ? undefined : { date: localDate(now), percent } }, now))
    },
    approveMainRelease() {
      return run((data, now) => setAgents(data, { mainReleaseApprovedAt: now.toISOString() }, now))
    },
    codingWithAi(on) {
      return run((data, now) => setCoding(data, on, now))
    },
    devAreas(areaIds) {
      return run((data, now) => setDevAreas(data, areaIds, now))
    },
  }
}
