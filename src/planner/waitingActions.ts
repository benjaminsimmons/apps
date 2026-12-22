import type { Change } from './usePlanner.ts'
import { approve, askForChanges } from './waiting.ts'

export interface WaitingActions {
  /** Approves the plan or build the task waits for, so nothing is waiting any more. */
  approve(taskId: string): boolean
  /** Sends the task back with a dated note line saying what to change; nothing is waiting any more. */
  askForChanges(taskId: string, what: string): boolean
}

/** The actions of the Waiting for Ben page. Each runs one change and says whether it was made. */
export function waitingActions(run: (change: Change, replaceUnreadable?: boolean) => boolean): WaitingActions {
  return {
    approve(taskId) {
      return run((data, now) => approve(data, taskId, now))
    },
    askForChanges(taskId, what) {
      return run((data, now) => askForChanges(data, taskId, what, now))
    },
  }
}
