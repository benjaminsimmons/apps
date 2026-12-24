# planner checkReadiness.ts

**File:** `src/planner/checkReadiness.ts`
**Tests:** `tests/planner-checkReadiness.test.ts`
**Depends on:** `src/planner/types.ts`, `src/shared/attachments.ts`, `src/shared/gemini.ts`, `src/shared/geminiFiles.ts`, `src/planner/readiness.ts`

## Purpose
Runs one readiness check ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft"): gathers
the task's images and the files in its attachment folder that Gemini can read, asks Gemini with them, and gives its verdict.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
import type { AttachmentKey, AttachmentStore } from '../shared/attachments.ts'
import type { GeminiFile } from '../shared/gemini.ts'
import type { Readiness } from './readiness.ts'

/** Asks Gemini a question with files; the task panel gives one that uses the person's key and READINESS_MODEL. */
export type AskWithFiles = (prompt: string, files: GeminiFile[]) => Promise<string>

export function checkReadiness(task: Task, data: PlannerData, store: AttachmentStore | null, key: AttachmentKey, ask: AskWithFiles): Promise<Readiness | null>
```

## Rules
- **images**: each of the task's own images (`task.attachments`, oldest first) is named by its caption, trimmed, or `Image <n>` when that is blank (`n` its place, from 1). `dataUrlFile(image.data)` turns it into a file; one it turns is sent, and one it cannot (null) is left out by name.
- **folder**: when `store` is not null, `store.list(key)` gives the folder (nothing when it gives null). A folder file whose `geminiType(file.name, '')` is null, and every folder file when the store has no `read`, is left out by name without being read. The others are read with `store.read(key, file)`, in order, and given to `filesForGemini` as `{ name: file.name, blob }`, which decides what of them is sent and what is left out.
- **prompt**: the files sent are the images' then `filesForGemini`'s; the names sent are in the same order. The names left out are the images', then the folder files not read, then `filesForGemini`'s `skipped`. It calls `ask(readinessPrompt(task, data, sent, skipped), files)` once and gives `parseReadiness` of the answer.
- **errors**: an error from the store or from `ask` passes through unchanged; when the store fails, `ask` is not called.

## Shape
```ts
for (const [i, image] of (task.attachments ?? []).entries()) {
  const caption = image.caption.trim()
  const name = caption === '' ? 'Image ' + String(i + 1) : caption
  const file = dataUrlFile(image.data)
  if (file === null) skipped.push(name)
  else { files.push(file); sent.push(name) }
}
```

## Out of scope
Showing the result (`ReadinessCheck.tsx`), choosing the model, saving anything.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
