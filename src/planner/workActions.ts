import type { Change } from './usePlanner.ts'
import type { AgentName, Decision, DocumentType, LineComment } from './workTypes.ts'
import { addRound } from './rounds.ts'
import { decide } from './workWaiting.ts'

export interface WorkActions {
  /** Adds a document to the task as its next round ("Planner: documents in rounds, each approval tied to the exact text"). */
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
  /** Records Ben's answer on the latest round of the task's document; Send back needs a comment ("Planner: approve or send back from Waiting for Ben"). */
  decide(taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]): boolean
}

/** The work-order actions. Each runs one change and says whether it was made. */
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions {
  return {
    submitDocument(taskId, type, body, by) {
      return run((data, now) => addRound(data, taskId, type, body, by, now))
    },
    decide(taskId, type, answer, comments) {
      return run((data, now) => decide(data, taskId, type, answer, comments, now))
    },
  }
}
