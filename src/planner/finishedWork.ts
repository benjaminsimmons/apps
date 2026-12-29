/** Finished work orders' documents, kept in a file of their own beside Planner's, so the file every device loads stays small
 * ("Planner: keep finished work orders' documents outside the main Planner file"). A document is copied there first; only a
 * later pass that finds the copy there, the same text, empties it in Planner's file. Nothing is ever taken out of the new file. */
import type { TextStore } from '../shared/storage.ts'
import type { PlannerData, Task } from './types.ts'
import type { WorkDocument } from './workTypes.ts'
import { documentName } from './briefSummary.ts'
import { fingerprint, fingerprintOf } from './decisions.ts'
import { readKept, type KeptDocument } from './workShape.ts'

export const FINISHED_FILE = 'planner-finished-work.json'
/** A task finished more recently than this keeps its documents, in case it is opened again. */
export const FINISHED_AFTER_MS = 24 * 60 * 60 * 1000

export const FINISHED_UNREADABLE = FINISHED_FILE + ' could not be read, so nothing was changed.'

/** The new file's documents; none when there is no file yet. Throws when it is not one of ours, so it is never written over. */
export function parseFinished(text: string | null): KeptDocument[] {
  if (text === null) return []
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw new Error(FINISHED_UNREADABLE) }
  const documents = readKept(raw)
  if (documents === null) throw new Error(FINISHED_UNREADABLE)
  return documents
}

const serialise = (documents: KeptDocument[]): string => JSON.stringify({ version: 1, documents }, null, 1)

/** The kept copy of a task's document: the one with its text, or, when an older version of Planner dropped the note of
 * which text it was, the last kept for that round. */
function keptFor(kept: KeptDocument[], taskId: string, doc: WorkDocument): KeptDocument | undefined {
  const mine = kept.filter((k) => k.taskId === taskId && k.type === doc.type && k.round === doc.round)
  return doc.body === '' && doc.moved === undefined ? mine.at(-1) : mine.find((k) => k.fingerprint === fingerprintOf(doc))
}

const isFinished = (t: Task, now: Date): boolean =>
  t.done && t.deleted !== true && now.getTime() - Date.parse(t.completedAt ?? t.updatedAt) > FINISHED_AFTER_MS

/** A document still to be moved, or emptied with no note of where its text went. */
const toMove = (d: WorkDocument): boolean => d.body !== '' || d.moved === undefined

/** The finished tasks with documents still in Planner's file. */
export function finishedToMove(data: PlannerData, now: Date): Task[] {
  return data.tasks.filter((t) => t.work?.documents.some(toMove) === true && isFinished(t, now))
}

/** The open tasks whose documents' text is in the new file: a finished task opened again, whose text the agents need back. */
export const reopenedToFill = (data: PlannerData): Task[] => data.tasks.filter((t) => !t.done && t.deleted !== true && hasMoved(t))

/** Copies finished tasks' documents to the new file, and gives back the kept documents found there before this pass,
 * which are safe to empty in Planner's file. Reads and writes nothing when there is nothing to move either way. */
export async function keepFinished(store: TextStore, data: PlannerData, now: Date): Promise<KeptDocument[]> {
  const tasks = finishedToMove(data, now)
  if (tasks.length === 0 && reopenedToFill(data).length === 0) return []
  const kept = parseFinished(await store.read(FINISHED_FILE))
  const missing = tasks.flatMap((t) => (t.work?.documents ?? [])
    .filter((d) => d.body !== '' && keptFor(kept, t.id, d)?.body !== d.body)
    .map((d): KeptDocument => ({ taskId: t.id, type: d.type, round: d.round, submittedAt: d.submittedAt, by: d.by, fingerprint: fingerprint(d.body), body: d.body })))
  if (missing.length > 0) await store.write(FINISHED_FILE, serialise([...kept, ...missing]))
  return kept
}

/** One millisecond on: later than every older copy of the same task, and earlier than any real change to it, so an old copy
 * never brings the text back and a change made on another device meanwhile is never lost. */
const justAfter = (at: string): string => new Date(Date.parse(at) + 1).toISOString()

/** The document with its text left in the new file, or as it was when the same text is not there. */
function emptied(kept: KeptDocument[], taskId: string, d: WorkDocument): WorkDocument {
  const copy = toMove(d) ? keptFor(kept, taskId, d) : undefined
  if (copy === undefined || (d.body !== '' && copy.body !== d.body)) return d
  return { ...d, body: '', moved: { fingerprint: copy.fingerprint, name: documentName({ ...d, body: copy.body }) } }
}

/** The document with its text put back, or as it was when it is not in the new file. */
function filled(kept: KeptDocument[], taskId: string, d: WorkDocument): WorkDocument {
  const copy = d.body === '' ? keptFor(kept, taskId, d) : undefined
  return copy === undefined ? d : { type: d.type, round: d.round, body: copy.body, submittedAt: d.submittedAt, by: d.by }
}

/** The task with each document changed by `change`; the same task when none changes. */
function withDocuments(task: Task, change: (d: WorkDocument) => WorkDocument): Task {
  if (task.work === undefined) return task
  const documents = task.work.documents.map(change)
  return documents.every((d, i) => d === task.work?.documents[i]) ? task : { ...task, work: { ...task.work, documents } }
}

/** The data with each finished task's documents emptied where `kept` holds the same text, and those of a task opened again put back. */
export function moveDocuments(data: PlannerData, kept: KeptDocument[], now: Date): PlannerData {
  const finished = new Set(finishedToMove(data, now))
  const reopened = new Set(reopenedToFill(data))
  const tasks = data.tasks.map((t) => {
    const next = finished.has(t) ? withDocuments(t, (d) => emptied(kept, t.id, d)) : reopened.has(t) ? withDocuments(t, (d) => filled(kept, t.id, d)) : t
    return next === t ? t : { ...next, updatedAt: justAfter(t.updatedAt) }
  })
  return tasks.every((t, i) => t === data.tasks[i]) ? data : { ...data, tasks }
}

/** True when the task has a document whose text is in the new file. */
export function hasMoved(task: Task): boolean {
  return task.work?.documents.some((d) => d.body === '') === true
}

/** The data with every moved document's text read back, for reading or a backup, with its times unchanged.
 * Throws, with a message to show, when the new file cannot be read; a document not in it stays empty. */
export async function withFinished(store: TextStore, data: PlannerData): Promise<PlannerData> {
  if (!data.tasks.some(hasMoved)) return data
  const kept = parseFinished(await store.read(FINISHED_FILE))
  return { ...data, tasks: data.tasks.map((t) => withDocuments(t, (d) => filled(kept, t.id, d))) }
}
