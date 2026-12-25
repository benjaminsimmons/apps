import type { Change } from './usePlanner.ts'
import { addImage, withoutImage } from './taskImages.ts'

export interface ImageActions {
  /** Adds the image (a PNG or JPEG data URL of at most 80 KB) to the task with its caption; false when it could not be added. */
  attachImage(taskId: string, image: string, caption: string): boolean
  /** Takes the image off the task; false when it could not be saved. */
  removeImage(taskId: string, imageId: string): boolean
}

/**
 * The actions that put an image on a task, which Claude's edit tool calls as `attachImage` ("Planner: show Claude's screenshots on a task"), and take one off.
 */
export function imageActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ImageActions {
  return {
    attachImage(taskId, image, caption) {
      return run((data, now) => addImage(data, taskId, image, caption, now, newId))
    },
    removeImage(taskId, imageId) {
      return run((data, now) => withoutImage(data, taskId, imageId, now))
    },
  }
}
