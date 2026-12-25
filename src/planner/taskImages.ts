/** Images on a task, such as Claude's before and after screenshots ("Planner: show Claude's screenshots on a task"). */
import type { PlannerData, Task, TaskImage } from './types.ts'
import { PlannerError } from './lists.ts'
import { dayLabel, todayString } from '../shared/dates.ts'

/** The most characters an image's data URL may have: 80 KB. */
export const IMAGE_LIMIT = 80 * 1024
/** The most characters a caption may have. */
export const MAX_CAPTION = 200
const PATTERN = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]*={0,2}$/

/** True for a PNG or JPEG data URL in base64 of at most 80 KB. */
export function isImageData(data: string): boolean {
  return PATTERN.test(data) && data.length <= IMAGE_LIMIT
}

/** The task's images, oldest first. */
export function taskImages(task: Task): TaskImage[] {
  return (task.attachments ?? []).filter((a) => a.kind === 'image').sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0))
}

/** The data with the image added to the task, with its caption and the time now; the data itself when there is no such task. */
export function addImage(data: PlannerData, taskId: string, image: string, caption: string, now: Date, newId: () => string): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (task === undefined) return data
  if (!PATTERN.test(image)) throw new PlannerError('Only PNG and JPEG images can be attached.')
  if (image.length > IMAGE_LIMIT) throw new PlannerError('The image is over 80 KB: make it smaller first.')
  const text = caption.trim()
  if (text.length > MAX_CAPTION) throw new PlannerError('A caption can be at most 200 characters.')
  const at = now.toISOString()
  const updated: Task = { ...task, attachments: [...(task.attachments ?? []), { id: newId(), kind: 'image', data: image, caption: text, at }], updatedAt: at }
  return { ...data, tasks: data.tasks.map((t) => (t === task ? updated : t)) }
}

/** The data with that image taken off the task, its change time now, so the removal wins when files merge; the data itself when there is no such task or image. */
export function withoutImage(data: PlannerData, taskId: string, imageId: string, now: Date): PlannerData {
  const task = data.tasks.find((t) => t.id === taskId && !t.deleted)
  if (task === undefined || !(task.attachments ?? []).some((a) => a.id === imageId)) return data
  const { attachments, ...rest } = task
  const left = (attachments ?? []).filter((a) => a.id !== imageId)
  const updated: Task = { ...rest, ...(left.length > 0 && { attachments: left }), updatedAt: now.toISOString() }
  return { ...data, tasks: data.tasks.map((t) => (t === task ? updated : t)) }
}

/** A file's attachments: good images, and other kinds as they are, so a later version's survive; undefined when none are left. */
export function cleanAttachments(raw: unknown): TaskImage[] | undefined {
  if (!Array.isArray(raw)) return undefined
  const kept = raw.filter((a): a is TaskImage => {
    if (typeof a !== 'object' || a === null || Array.isArray(a)) return false
    const r = a as Record<string, unknown>
    if (typeof r.id !== 'string' || typeof r.kind !== 'string') return false
    if (r.kind !== 'image') return true
    return typeof r.data === 'string' && isImageData(r.data) && typeof r.caption === 'string' && typeof r.at === 'string' && !Number.isNaN(Date.parse(r.at))
  })
  return kept.length === 0 ? undefined : kept
}

/** When an image was added, in local time, such as `Fri 5 Mar 2027, 09:07`. */
export function imageTime(at: string): string {
  const d = new Date(at)
  const two = (n: number) => String(n).padStart(2, '0')
  return dayLabel(todayString(d)) + ' ' + d.getFullYear() + ', ' + two(d.getHours()) + ':' + two(d.getMinutes())
}
