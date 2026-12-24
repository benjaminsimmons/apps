# shared geminiFiles.ts

**File:** `src/shared/geminiFiles.ts`
**Tests:** `tests/shared-geminiFiles.test.ts`
**Depends on:** `src/shared/gemini.ts`

## Purpose
Turns attached files into what Gemini reads alongside a question: the kinds it can read (pictures, PDFs, text), in base64,
up to the size one request can carry, and says by name which files were sent and which were left out
("Planner: a readiness check with Gemini before Start work, in place of the spec card draft").

## Interface
```ts
import type { GeminiFile } from './gemini.ts'

/** A file to offer Gemini: its name and its contents. */
export interface NamedBlob {
  name: string
  blob: Blob
}

/** The files to send, and the names of those sent and of those left out, each in the order given. */
export interface FilesForGemini {
  files: GeminiFile[]
  sent: string[]
  skipped: string[]
}

/** The most bytes of files sent in one question: Gemini takes 20 MB a request, and base64 makes a file a third bigger. */
export const GEMINI_FILE_BYTES = 14 * 1024 * 1024

export function geminiType(name: string, type: string): string | null
export function dataUrlFile(dataUrl: string): GeminiFile | null
export function filesForGemini(files: NamedBlob[]): Promise<FilesForGemini>
```

## Rules
- **type**: `geminiType(name, type)` lower-cases `type`, drops anything from its first `;`, and trims it. When the result is one of `image/png`, `image/jpeg`, `image/webp`, `image/heic`, `image/heif`, `application/pdf`, `text/plain`, `text/markdown`, `text/csv`, `text/html`, that is the answer. When it is `''` or `application/octet-stream`, the type comes from the name's extension (after its last `.`, lower-cased): `png` `image/png`, `jpg` and `jpeg` `image/jpeg`, `webp` `image/webp`, `heic` `image/heic`, `pdf` `application/pdf`, `txt` `text/plain`, `md` `text/markdown`, `csv` `text/csv`, `html` `text/html`. Anything else is null, and a real type that is not in the list is null whatever the name says. Examples: `geminiType('Shot.PNG', '')` is `'image/png'`; `geminiType('page.html', 'Text/HTML; charset=utf-8')` is `'text/html'`; `geminiType('shot.png', 'application/zip')` is null; `geminiType('README', '')` is null.
- **data-url**: `dataUrlFile('data:image/png;base64,iVBOR')` is `{ mimeType: 'image/png', data: 'iVBOR' }`. It matches `/^data:([^;,]+);base64,(.+)$/`; null when it does not match, or when `geminiType('', <its type>)` is null.
- **read**: `filesForGemini` goes through the files in order. Each file it sends is read as base64 and added as `{ mimeType: geminiType(name, blob.type), data }`, and its name goes in `sent`.
- **skip**: a file is not read, and its name goes in `skipped`, when `geminiType(file.name, file.blob.type)` is null, or when the sizes (`blob.size`) of the files sent so far plus its own would be more than `GEMINI_FILE_BYTES`. A later, smaller file can still be sent. Example: files of 3 bytes, a zip, `GEMINI_FILE_BYTES - 2` bytes and 2 bytes send the first and last, and skip the zip and the big one.
- **base64**: read with `FileReader`'s `readAsDataURL` and keep what follows the first comma of its result. Never `Blob.arrayBuffer`, `btoa` over text, or `Buffer`: the test browser lacks some of them.

## Shape
```ts
function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => { const url = String(reader.result); resolve(url.slice(url.indexOf(',') + 1)) }
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'))
    reader.readAsDataURL(blob)
  })
}
```

## Out of scope
Shrinking images, reading Word or spreadsheet files, where the files come from (the caller reads them).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { GeminiFile } from './gemini.ts'

/** A file to offer Gemini: its name and its contents. */
export interface NamedBlob {
  name: string
  blob: Blob
}

/** The files to send, and the names of those sent and of those left out, each in the order given. */
export interface FilesForGemini {
  files: GeminiFile[]
  sent: string[]
  skipped: string[]
}

/** The most bytes of files sent in one question: Gemini takes 20 MB a request, and base64 makes a file a third bigger. */
export const GEMINI_FILE_BYTES = 14 * 1024 * 1024

const READABLE = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif', 'application/pdf', 'text/plain', 'text/markdown', 'text/csv', 'text/html']

const BY_EXTENSION: Record<string, string> = {
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', heic: 'image/heic',
  pdf: 'application/pdf', txt: 'text/plain', md: 'text/markdown', csv: 'text/csv', html: 'text/html',
}

/** The type Gemini reads a file as, from its own type or, when that is blank or unknown, its name; null when Gemini cannot read it. */
export function geminiType(name: string, type: string): string | null {
  const cut = type.toLowerCase()
  const semi = cut.indexOf(';')
  const clean = (semi === -1 ? cut : cut.slice(0, semi)).trim()
  if (READABLE.includes(clean)) return clean
  if (clean !== '' && clean !== 'application/octet-stream') return null
  const dot = name.lastIndexOf('.')
  if (dot === -1) return null
  return BY_EXTENSION[name.slice(dot + 1).toLowerCase()] ?? null
}

/** A `data:<type>;base64,<data>` address as a file Gemini reads, or null. */
export function dataUrlFile(dataUrl: string): GeminiFile | null {
  const found = /^data:([^;,]+);base64,(.+)$/.exec(dataUrl)
  if (found === null) return null
  const mimeType = geminiType('', found[1])
  return mimeType === null ? null : { mimeType, data: found[2] }
}

function base64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => { const url = String(reader.result); resolve(url.slice(url.indexOf(',') + 1)) }
    reader.onerror = () => reject(reader.error ?? new Error('The file could not be read.'))
    reader.readAsDataURL(blob)
  })
}

/** The files Gemini can read, in base64 and up to GEMINI_FILE_BYTES in all, with the names of those sent and left out. */
export async function filesForGemini(files: NamedBlob[]): Promise<FilesForGemini> {
  const result: FilesForGemini = { files: [], sent: [], skipped: [] }
  let bytes = 0
  for (const file of files) {
    const mimeType = geminiType(file.name, file.blob.type)
    if (mimeType === null || bytes + file.blob.size > GEMINI_FILE_BYTES) {
      result.skipped.push(file.name)
      continue
    }
    bytes += file.blob.size
    result.files.push({ mimeType, data: await base64(file.blob) })
    result.sent.push(file.name)
  }
  return result
}
```
