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
