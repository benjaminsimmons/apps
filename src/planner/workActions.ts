import type { Change } from './usePlanner.ts'
import type { AgentName, DocumentType } from './workTypes.ts'
import { addRound } from './rounds.ts'

export interface WorkActions {
  /** Adds a document to the task as its next round ("Planner: documents in rounds, each approval tied to the exact text"). */
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
}

/** The work-order actions. Each runs one change and says whether it was made. */
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions {
  return {
    submitDocument(taskId, type, body, by) {
      return run((data, now) => addRound(data, taskId, type, body, by, now))
    },
  }
}
