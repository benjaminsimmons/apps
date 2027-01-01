import type { Change } from './usePlanner.ts'
import type { AgentName, Decision, DocumentType, LineComment, WorkOrder } from './workTypes.ts'
import { addRound } from './rounds.ts'
import { checkDocument } from './documentStandards.ts'
import { decide } from './workWaiting.ts'
import { setWork } from './workWrite.ts'
import { saveReview } from './geminiReview.ts'
import { startWork } from './startWork.ts'
import { tryAgain } from './stoppedWork.ts'
import { takeOut } from './outOfQueue.ts'

export interface WorkActions {
  /** Adds a document to the task as its next round, unless it breaks the standard for its kind ("Planner: documents in rounds, each approval tied to the exact text"). */
  submitDocument(taskId: string, type: DocumentType, body: string, by: AgentName): boolean
  /** Records Ben's answer on the latest round of the task's document; Send back needs a comment ("Planner: approve or send back from Waiting for Ben"). */
  decide(taskId: string, type: DocumentType, answer: Decision['answer'], comments: LineComment[]): boolean
  /** Saves a runner's work order on the task; steps and sent documents already there never change ("Planner: merge a copy file per agent, not only Claude's"). */
  setWork(taskId: string, work: WorkOrder): boolean
  /** Saves Gemini's findings on a task's branch diff onto the task ("Planner: Gemini reviews a task's branch diff"). */
  geminiReview(taskId: string, branch: string, findings: string): boolean
  /** Writes a new work order on each task named that can start, with roles from the Agents page ("Planner: start work on a task or a Focus plan from Planner"). */
  startWork(taskIds: string[]): boolean
  /** Gives a stopped task's agents fresh tries ("Build queue: when an agent uses up its tries at a build or fix, the task tells you and says what you can do"). */
  tryAgain(taskId: string): boolean
  /** Takes one started task out of the build queue; startWork puts it back ("App Builder: take one task out of the build queue without stopping the rest"). */
  takeOut(taskId: string): boolean
}

/** The work-order actions. Each runs one change and says whether it was made. */
export function workActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WorkActions {
  return {
    submitDocument(taskId, type, body, by) {
      return run((data, now) => {
        checkDocument(type, body)
        return addRound(data, taskId, type, body, by, now)
      })
    },
    decide(taskId, type, answer, comments) {
      return run((data, now) => decide(data, taskId, type, answer, comments, now))
    },
    setWork(taskId, work) {
      return run((data, now) => setWork(data, taskId, work, now))
    },
    geminiReview(taskId, branch, findings) {
      return run((data, now) => saveReview(data, taskId, branch, findings, now))
    },
    startWork(taskIds) {
      return run((data, now) => startWork(data, taskIds, now))
    },
    tryAgain(taskId) {
      return run((data, now) => tryAgain(data, taskId, now))
    },
    takeOut(taskId) {
      return run((data, now) => takeOut(data, taskId, now))
    },
  }
}
