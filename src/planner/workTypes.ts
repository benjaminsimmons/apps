/** The work order on a task, and Ben's decisions on its documents, as `spec/work-order.md` sets them out
 * ("Planner: a work order on each task (roles, stage, agent per step, checks, cost)"). Types only. */

/** Any adapter's name: agents are swappable, so a name this version does not know is kept. */
export type AgentName = 'qwen' | 'gemini' | 'claude' | 'claude-cloud' | (string & {})

/** The roles on a task: writing the cards and tests, building, testing, fixing and reviewing. */
export type Role = 'cards' | 'build' | 'test' | 'fix' | 'review'

/** One step a runner took, appended by the runner and never rewritten. */
export interface WorkStep {
  role: Role
  agent: AgentName
  attempts: number
  minutes: number
  result: 'passed' | 'failed' | 'handed off'
  /** An ISO time. */
  at: string
  note?: string
  /** The Claude tokens this step spent; left out for none. */
  claudeTokens?: number
  /** The Qwen tokens this step spent, shown on the work order ("Planner: show Qwen's tokens on a work order"); left out for none. */
  qwenTokens?: number
  /** The Gemini tokens this step spent ("Planner: the scoreboard shows no tokens for Gemini"); left out for none. */
  geminiTokens?: number
  /** Claude's tokens apart ("Build queue: record input, output and cache-read tokens separately"): input, cache writes
   * included, and output make up claudeTokens; cache reads are kept apart and left out of it. Left out by older steps. */
  claudeInputTokens?: number
  claudeOutputTokens?: number
  claudeCacheReadTokens?: number
}

/** One check a runner ran, such as `tsc` or `released`. */
export interface WorkCheck {
  name: string
  passed: boolean
  output?: string
  at: string
}

/** What the task has cost so far. */
export interface WorkCost {
  claudeTokens: number
  geminiTokens: number
  qwenMinutes: number
  /** The Qwen tokens spent so far; left out by work orders written before the runner counted them. */
  qwenTokens?: number
}

/** The kinds of document an agent sends Ben, in the order the work makes them. */
export type DocumentType = 'plan' | 'cards' | 'build review' | 'walkthrough' | 'result'

/** A document an agent sent. A sent document is never edited: a correction is a new round. */
export interface WorkDocument {
  type: DocumentType
  round: number
  body: string
  submittedAt: string
  by: AgentName
  /** Given once the task is finished and the text is in planner-finished-work-<taskId>.json; `body` is then ''. The fingerprint
   * is the text's, so an approval of it still holds; the name is what the document is called ("Brief", "Cards"); and taskId
   * is the task it was moved from, so a copy of the task still finds it. */
  moved?: { fingerprint: string; name: string; taskId: string }
}

/** The work order on a task, kept in its optional `work` field. */
export interface WorkOrder {
  /** Who does each role on this task; a role left out uses the Agents page default. */
  roles: Partial<Record<Role, AgentName>>
  steps: WorkStep[]
  checks: WorkCheck[]
  cost: WorkCost
  documents: WorkDocument[]
  /** True when the task changes saved data, so its cards need Ben's approval; left out when it does not. */
  touchesSavedData?: boolean
  /** An ISO time: when Start work in Planner wrote this work order ("Planner: start work on a task or a Focus plan from Planner");
   * left out of one a runner wrote. */
  startedAt?: string
  /** An ISO time: when Try again was last pressed on stopped work; the runner counts only the tries after it. Only the app writes it. */
  triedAgainAt?: string
  /** Whether the task was last taken out of the build queue or put back, and when (an ISO time); left out until it is first taken out. */
  queue?: { out: boolean; at: string }
}

/** A comment Ben made on one line of a document: the line's number, 1 first, its text, and the comment. */
export interface LineComment {
  line: number
  text: string
  comment: string
}

/** Ben's answer on one round of a document, written by the app only, when he presses a button. */
export interface Decision {
  documentType: DocumentType
  round: number
  answer: 'approve' | 'send back' | 'drop'
  comments?: LineComment[]
  /** A short hash of the exact document body answered. */
  fingerprint: string
  at: string
}

/** Where a task's work stands, worked out from its work order and decisions and never stored. */
export type Stage = 'cards' | 'build' | 'test' | 'review' | 'waiting for Ben' | 'sent back' | 'approved' | 'released' | 'dropped'

/** The Agents page's settings (Planner `settings.agents`), written by the app only, when Ben changes them
 * ("Planner: an Agents page with who does each role, and a Claude running low switch"). */
export interface AgentSettings {
  /** The agents for each role, in the order they are tried, cheapest first. */
  roles: Record<Role, AgentName[]>
  /** Moves every role Claude would take first to Gemini first, as the runner does. */
  claudeRunningLow: boolean
  /** No new work starts. */
  paused: boolean
  /** No new build starts while this many items wait on Ben. */
  waitingLimit: number
  /** The share of Claude's 5-hour or weekly limit, as a whole percentage, at which the runner counts Claude as running low; left out for 80
   * ("Build queue: follow Claude's 5-hour and weekly limits, not a monthly cap"). */
  claudeUsageLimit?: number
  /** How much of Claude's weekly limit, as a percentage, Claude may have used by the end of `date` (a local YYYY-MM-DD),
   * the day it was set; any other day uses the default ("Planner: allow Claude a share of its weekly limit each day"). */
  claudeDayAllowance?: { date: string, percent: number }
  /** When the person approved releasing integration to main, an ISO time; the runner releases once, then waits for the next
   * approval ("Build queue: work orders approved on the test site are queued for release to main, with one approval for the release"). */
  mainReleaseApprovedAt?: string
}
