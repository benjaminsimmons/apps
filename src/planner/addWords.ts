import type { Repeat } from './types.ts'
import { readTask, type TaskWhen } from './readTask.ts'

/** Adds a task; `when` is given only when its words said a date, time or repeat. */
export type AddNew = (title: string, repeat: Repeat, when?: TaskWhen) => boolean

/** Adds a task from its words, with the date they say unless `asTyped`. */
export function addWords(onAdd: AddNew, words: string, repeat: Repeat, asTyped: boolean, now: Date): boolean {
  const read = asTyped ? null : readTask(words, now)
  if (read === null) return onAdd(words, repeat)
  const { title, ...when } = read
  return onAdd(title, repeat, when)
}
