import type { FetchLike } from '../src/shared/driveStore.ts'

/** A stand-in for Gemini that always answers `text`, and keeps what it was asked in `asked`. */
export const geminiReply = (text: string, asked: string[] = []): FetchLike => async (_url, init) => {
  asked.push(String(init?.body ?? ''))
  return { ok: true, status: 200, text: async () => '', json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) }
}
