import type { PlannerData, Task } from './types.ts'
import type { AttachmentKey, AttachmentStore } from '../shared/attachments.ts'
import type { GeminiFile } from '../shared/gemini.ts'
import { dataUrlFile, filesForGemini, geminiType, type NamedBlob } from '../shared/geminiFiles.ts'
import { parseReadiness, readinessPrompt, type Readiness } from './readiness.ts'

/** Asks Gemini a question with files; the task panel gives one that uses the person's key and READINESS_MODEL. */
export type AskWithFiles = (prompt: string, files: GeminiFile[]) => Promise<string>

/** One readiness check: the task's images and readable folder files go to Gemini with the task, and its verdict comes back. */
export async function checkReadiness(task: Task, data: PlannerData, store: AttachmentStore | null, key: AttachmentKey, ask: AskWithFiles): Promise<Readiness | null> {
  const files: GeminiFile[] = []
  const sent: string[] = []
  const skipped: string[] = []
  for (const [i, image] of (task.attachments ?? []).entries()) {
    const caption = image.caption.trim()
    const name = caption === '' ? 'Image ' + String(i + 1) : caption
    const file = dataUrlFile(image.data)
    if (file === null) skipped.push(name)
    else { files.push(file); sent.push(name) }
  }
  const unread: string[] = []
  const blobs: NamedBlob[] = []
  const folder = store === null ? null : await store.list(key)
  if (store !== null && folder !== null) {
    for (const file of folder.files) {
      if (store.read === undefined || geminiType(file.name, '') === null) unread.push(file.name)
      else blobs.push({ name: file.name, blob: await store.read(key, file) })
    }
  }
  const fromFolder = await filesForGemini(blobs)
  const answer = await ask(readinessPrompt(task, data, [...sent, ...fromFolder.sent], [...skipped, ...unread, ...fromFolder.skipped]), [...files, ...fromFolder.files])
  return parseReadiness(answer)
}
