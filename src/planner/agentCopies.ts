/** Each agent's own copy of Planner's file, planner-<agent>.json, which Planner merges in as it merges Claude's.
 * A copy never carries Ben's decisions or the agent settings ("Planner: merge a copy file per agent, not only Claude's"). */
import type { PlannerData, Settings, Task } from './types.ts'
import type { AgentName } from './workTypes.ts'
import { PlannerError } from './lists.ts'

/** The agents that keep a copy, in the order Settings shows them. Claude in the cloud cannot reach the files, so its copy is CLOUD_FILE, below. */
export const COPY_AGENTS: AgentName[] = ['claude', 'qwen', 'gemini']

/** The name of the agent's copy, for example `planner-qwen.json`. */
export function copyFile(agent: AgentName): string {
  return 'planner-' + agent + '.json'
}

/** The copy a Claude cloud session keeps in a private GitHub repository, which Planner reads with a token
 * ("Planner: merge a cloud session's copy from a private GitHub repo"). */
export const CLOUD_FILE = 'planner-cloud.json'

/** True when `name` ends with the name of an agent's copy, as it does in Drive, where the file name starts with the person's address,
 * or with the cloud session's copy. */
export function isCopyFile(name: string): boolean {
  return name.endsWith(CLOUD_FILE) || COPY_AGENTS.some((a) => name.endsWith(copyFile(a)))
}

export const COPY_ONLY = 'An agent\'s copy cannot hold the person\'s decisions or the agent settings: only Planner writes them, when the person presses a button.'

type WithAgents = Settings & { agents?: unknown }

/** The data as an agent's copy may hold it: no task's decisions, no agent settings, and no Coding with AI switch. */
export function copyOnly(data: PlannerData): PlannerData {
  const settings: WithAgents = { ...data.settings }
  delete settings.agents
  delete settings.codingWithAi
  delete settings.devAreas
  const tasks = data.tasks.map((t) => {
    if (t.decisions === undefined) return t
    const task: Task = { ...t }
    delete task.decisions
    return task
  })
  return { ...data, tasks, settings }
}

/** Throws COPY_ONLY when the data holds any decision or agent settings, which an agent's copy never may. */
export function checkCopyOnly(data: PlannerData): void {
  if ((data.settings as WithAgents).agents !== undefined || data.tasks.some((t) => t.decisions !== undefined)) throw new PlannerError(COPY_ONLY)
}

/** The merged data with each task's decisions exactly as in `mine`, the person's own file. */
export function keepDecisions(merged: PlannerData, mine: PlannerData): PlannerData {
  const own = new Map(mine.tasks.map((t) => [t.id, t.decisions]))
  return {
    ...merged,
    tasks: merged.tasks.map((t) => {
      const decisions = own.get(t.id)
      if (decisions === t.decisions) return t
      const task: Task = { ...t, decisions }
      if (decisions === undefined) delete task.decisions
      return task
    }),
  }
}
