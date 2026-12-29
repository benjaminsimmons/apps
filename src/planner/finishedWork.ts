/** Finished work orders' documents, kept in files of their own beside Planner's, one for each task, so the file every
 * device loads stays small ("Planner: keep finished work orders' documents outside the main Planner file"). A document is
 * copied there first; only a later pass that finds the copy there, the same text, empties it in Planner's file. One file
 * for each task means a late write from another device can only ever write that task's same text again. */
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData, Task } from './types.ts'
import type { WorkDocument } from './workTypes.ts'
import { documentName } from './briefSummary.ts'
import { fingerprint, fingerprintOf } from './decisions.ts'
import { readKept, type KeptDocument } from './workShape.ts'

export const FINISHED_START = 'planner-finished-work-'
/** A task finished more recently than this keeps its documents, in case it is opened again. */
export const FINISHED_AFTER_MS = 24 * 60 * 60 * 1000
/** The most tasks one pass moves, so a first pass over many never holds up a phone. */
export const TASKS_A_PASS = 10
const READ_TOGETHER = 6

/** The file with a task's documents. */
export const finishedFile = (taskId: string): string => FINISHED_START + taskId + '.json'

/** The kept documents read so far, by the id of the task whose file they are in. */
export type Kept = Map<string, KeptDocument[]>

/** What earlier passes did, so tasks take turns and a finished one with nothing to move is not read for ever. A task opened
 * again is always tried: its file may still be on its way to this device, and the agents wait for it. */
export interface Tried { times: Map<string, number>; nothing: Set<string> }
export const nothingTried = (): Tried => ({ times: new Map(), nothing: new Set() })

/** The documents in a task's file, none when there is no file. Throws when it is not one of ours, so it is never written over. */
async function readFile(store: TextStore, taskId: string): Promise<KeptDocument[]> {
  const text = await store.read(finishedFile(taskId))
  if (text === null) return []
  let raw: unknown = null
  try { raw = JSON.parse(text) } catch { /* said below */ }
  const documents = readKept(raw)
  if (documents === null) throw new Error(finishedFile(taskId) + ' could not be read.')
  return documents
}

/** Adds the documents not in the task's file yet, and gives back those that were there before. */
async function addTo(store: TextStore, taskId: string, title: string, documents: KeptDocument[]): Promise<KeptDocument[]> {
  const kept = await readFile(store, taskId)
  const missing = documents.filter((d) => !kept.some((k) => k.type === d.type && k.round === d.round && k.body === d.body))
  if (missing.length > 0) await store.write(finishedFile(taskId), JSON.stringify({ version: 1, taskId, title, documents: [...kept, ...missing] }, null, 1))
  return kept
}

/** True when the task has a document whose text is in a file of its own. */
export function hasMoved(task: Task): boolean {
  return task.work?.documents.some((d) => d.body === '') === true
}

/** The tasks whose files hold this task's moved documents: its own, or the one it was copied from. */
export const sources = (task: Task): string[] => [...new Set((task.work?.documents ?? []).filter((d) => d.body === '').map((d) => d.moved?.taskId ?? task.id))]

/** The kept copy of a document: the one with its text, or, when an older version of Planner dropped the note of which
 * text it was, the last kept for that round. */
function keptFor(kept: Kept, taskId: string, doc: WorkDocument): KeptDocument | undefined {
  const mine = (kept.get(doc.moved?.taskId ?? taskId) ?? []).filter((k) => k.type === doc.type && k.round === doc.round)
  return doc.body === '' && doc.moved === undefined ? mine.at(-1) : mine.find((k) => k.fingerprint === fingerprintOf(doc))
}

/** A document still to be moved, or emptied with no note of where its text went. */
const toMove = (d: WorkDocument): boolean => d.body !== '' || d.moved === undefined

/** The finished tasks with documents still in Planner's file. An id that would not make a safe file name is left alone. */
export function finishedToMove(data: PlannerData, now: Date): Task[] {
  return data.tasks.filter((t) => t.done && t.deleted !== true && t.work?.documents.some(toMove) === true && /^[\w-]{1,80}$/.test(t.id)
    && now.getTime() - Date.parse(t.completedAt ?? t.updatedAt) > FINISHED_AFTER_MS)
}

/** The open tasks whose documents' text is in a file of its own: finished tasks opened again, whose text the agents need back. */
export const reopenedToFill = (data: PlannerData): Task[] => data.tasks.filter((t) => !t.done && t.deleted !== true && hasMoved(t))

const triedKey = (t: Task): string => t.id + ' ' + t.updatedAt

/** One pass: copies finished tasks' documents to their files, and gives back what was in the files before it, which is safe
 * to empty in Planner's file or put back on a task opened again. A task whose file cannot be read or written is left for a
 * later pass. With `move` false (tasks kept in this browser only, where moving saves no room), it only reads for tasks opened again. */
export async function keepFinished(store: TextStore, data: PlannerData, now: Date, tried: Tried = nothingTried(), move = true): Promise<Kept> {
  const kept: Kept = new Map()
  const times = (t: Task) => tried.times.get(t.id) ?? 0
  const tasks = [...reopenedToFill(data), ...(move ? finishedToMove(data, now) : [])]
    .filter((t) => !tried.nothing.has(triedKey(t))).sort((a, b) => times(a) - times(b)).slice(0, TASKS_A_PASS)
  for (const t of tasks) {
    tried.times.set(t.id, times(t) + 1)
    try {
      const texts = t.done ? (t.work?.documents ?? []).filter((d) => d.body !== '') : []
      const before: Kept = new Map()
      for (const id of sources(t)) before.set(id, await readFile(store, id))
      if (texts.length > 0) {
        before.set(t.id, await addTo(store, t.id, t.title, texts.map((d) => ({ type: d.type, round: d.round, submittedAt: d.submittedAt, by: d.by, fingerprint: fingerprint(d.body), body: d.body }))))
      } else if (t.done && moved(t, before, now) === t) tried.nothing.add(triedKey(t))
      before.forEach((documents, id) => kept.set(id, documents))
    } catch { /* no internet, or a damaged file: nothing changes, and a later pass tries again */ }
  }
  return kept
}

/** The document with its text left in its file, or as it was when the same text is not there. */
function emptied(kept: Kept, taskId: string, d: WorkDocument): WorkDocument {
  const copy = toMove(d) ? keptFor(kept, taskId, d) : undefined
  if (copy === undefined || (d.body !== '' && copy.body !== d.body)) return d
  return { ...d, body: '', moved: { fingerprint: copy.fingerprint, name: documentName({ ...d, body: copy.body }), taskId } }
}

/** The document with its text put back, or as it was when it is not in its file. */
function filled(kept: Kept, taskId: string, d: WorkDocument): WorkDocument {
  const copy = d.body === '' ? keptFor(kept, taskId, d) : undefined
  return copy === undefined ? d : { type: d.type, round: d.round, body: copy.body, submittedAt: d.submittedAt, by: d.by }
}

/** The task with each document changed by `change`; the same task when none changes. */
function withDocuments(task: Task, change: (d: WorkDocument) => WorkDocument): Task {
  if (task.work === undefined) return task
  const documents = task.work.documents.map(change)
  return documents.every((d, i) => d === task.work?.documents[i]) ? task : { ...task, work: { ...task.work, documents } }
}

/** One millisecond on: later than every older copy of the same task, and earlier than any real change to it, so an old copy
 * never brings the text back and a change made on another device meanwhile is never lost. Times are compared as text, so one
 * written another way (with no milliseconds, or a time zone) gets the time now; null when even that is not later. */
function laterThan(at: string, now: Date): string | null {
  const next = Number.isNaN(Date.parse(at)) ? '' : new Date(Date.parse(at) + 1).toISOString()
  return [next, now.toISOString()].find((t) => t > at) ?? null
}

/** The task with its documents emptied when it is finished, or put back when it is open; the same task when none changes. */
function moved(task: Task, kept: Kept, now: Date): Task {
  const next = withDocuments(task, (d) => (task.done ? emptied : filled)(kept, task.id, d))
  const updatedAt = next === task ? null : laterThan(task.updatedAt, now)
  return updatedAt === null ? task : { ...next, updatedAt }
}

/** The data with each finished task's documents emptied where `kept` holds the same text, and those of a task opened again put back. */
export function moveDocuments(data: PlannerData, kept: Kept, now: Date): PlannerData {
  const due = new Set([...finishedToMove(data, now), ...reopenedToFill(data)])
  const tasks = data.tasks.map((t) => (due.has(t) ? moved(t, kept, now) : t))
  return tasks.every((t, i) => t === data.tasks[i]) ? data : { ...data, tasks }
}

/** The data with every moved document's text read back, for reading, a backup or an exported list, its times unchanged, and
 * how many documents could not be read; those stay empty. */
export async function withFinished(store: TextStore, data: PlannerData): Promise<{ data: PlannerData; missing: number }> {
  const ids = [...new Set(data.tasks.filter(hasMoved).flatMap(sources))]
  if (ids.length === 0) return { data, missing: 0 }
  const kept: Kept = new Map()
  for (let i = 0; i < ids.length; i += READ_TOGETHER) {
    await Promise.all(ids.slice(i, i + READ_TOGETHER).map(async (id) => { kept.set(id, await readFile(store, id).catch(() => [])) }))
  }
  const tasks = data.tasks.map((t) => withDocuments(t, (d) => filled(kept, t.id, d)))
  return { data: { ...data, tasks }, missing: tasks.flatMap((t) => t.work?.documents ?? []).filter((d) => d.body === '').length }
}

/** Copies the files of the tasks on the page from the place Planner saved in before to the one it saves in now.
 * `done` keeps the ones copied, so another try reads only the rest. False when any could not be copied, so it is tried again. */
export async function carryFinished(from: TextStore, to: TextStore, data: PlannerData, done: Set<string> = new Set()): Promise<boolean> {
  let all = true
  const titles = new Map(data.tasks.map((t) => [t.id, t.title]))
  for (const id of new Set(data.tasks.filter(hasMoved).flatMap(sources))) {
    if (done.has(id)) continue
    try {
      const documents = await readFile(from, id)
      if (documents.length > 0) await addTo(to, id, titles.get(id) ?? '', documents)
      done.add(id)
    } catch { all = false }
  }
  return all
}
