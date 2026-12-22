import type { Change } from './usePlanner.ts'
import { addImage } from './taskImages.ts'

export interface ImageActions {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) to the task with its caption; false when it could not be added. */
  attachImage(taskId: string, image: string, caption: string): boolean
}

/** 
 * The action that puts an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task").
 */
export function imageActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ImageActions {
  return {
    attachImage(taskId, image, caption) {
      return run((data, now) => addImage(data, taskId, image, caption, now, newId))
    }
  }
}
