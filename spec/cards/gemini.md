# gemini.ts

**File:** `src/shared/gemini.ts`
**Tests:** `tests/gemini.test.ts`
**Depends on:** `src/shared/driveStore.ts`

## Purpose
Asks Google's Gemini model a question with the user's own key, for the optional AI helpers in the apps.
Every app works without it; this is only called when the user has added a key.

## Interface
```ts
import type { FetchLike, FetchReply } from './driveStore.ts'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_UNREACHABLE = 'Could not reach Gemini. Check your internet connection and try again.'
export const GEMINI_BAD_KEY = 'Gemini did not accept your key. Check it in Settings.'
export const GEMINI_BUSY = 'Gemini is busy, or your free allowance is used up. Try again later.'

export function geminiUrl(model: string): string
export function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<string>
```

## Rules
- **url**: `geminiUrl('m1')` is `'https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent'`.
- **no-key**: when `apiKey` is empty or only spaces, `askGemini` rejects with an `Error` whose message is `'No Gemini key: add your own key in Settings to use this.'` and sends nothing.
- **request**: it sends one request to `geminiUrl(model)` (default model `GEMINI_MODEL`) with method `'POST'`, headers `Content-Type` `'application/json'` and `x-goog-api-key` set to the trimmed key, and the body `JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })`.
- **answer**: it resolves to the text of every part of the first candidate joined with no separator. The reply's JSON looks like `{ candidates: [{ content: { parts: [{ text: 'Hel' }, { text: 'lo' }] } }] }`, which gives `'Hello'`.
- **unreachable**: when `fetchFn` itself rejects (no internet, for example), `askGemini` rejects with `new Error(GEMINI_UNREACHABLE)`, never the browser's own words such as `Failed to fetch`.
- **http-error**: when the reply has `ok` false, it rejects with an `Error` whose message is `GEMINI_BAD_KEY` for status 400, 401 or 403; `GEMINI_BUSY` for 429; and otherwise `'Gemini error '` followed by the status (example: `'Gemini error 500'`).
- **google-reason**: for status 400, 401 or 403, it also reads the reply's JSON, which Google sends as `{ error: { code, message, status } }`. When `error.message` is a string that is not empty once trimmed, the `Error`'s message is `GEMINI_BAD_KEY`, a line break (`'\n'`), `'Google said: '` and the trimmed message, so the user sees Google's own reason (such as `'User location is not supported for the API use.'`) on its own line under ours. A message longer than 300 characters is cut to its first 299 followed by `'…'`. When the reply has no such message, or its JSON cannot be read (`json()` rejects), the message is `GEMINI_BAD_KEY` alone. Read it with `typeof` checks in a small helper `googleReason(response: FetchReply): Promise<string>` that returns `''` when there is none; never `any`. Other statuses keep their own words.
- **no-answer**: when the reply has no candidates or no text parts, it rejects with an `Error` whose message is `'Gemini gave no answer.'`. Check the reply's shape with `typeof` and `Array.isArray`; do not use `any`.

## Shape
Read the answer with a small type guard, never with `any`:
```ts
function answerText(body: unknown): string {
  if (typeof body !== 'object' || body === null || !('candidates' in body)) return ''
  const candidates = body.candidates
  if (!Array.isArray(candidates) || candidates.length === 0) return ''
  const first: unknown = candidates[0]
  if (typeof first !== 'object' || first === null || !('content' in first)) return ''
  const content: unknown = first.content
  if (typeof content !== 'object' || content === null || !('parts' in content) || !Array.isArray(content.parts)) return ''
  let text = ''
  for (const part of content.parts as unknown[]) {
    if (typeof part === 'object' && part !== null && 'text' in part && typeof part.text === 'string') text += part.text
  }
  return text
}
```
An empty result means "no answer".
Wrap only the `fetchFn` call in `try`/`catch`:
```ts
let response: FetchReply
try {
  response = await fetchFn(url, { method: 'POST', headers, body })
} catch {
  throw new Error(GEMINI_UNREACHABLE)
}
```
`FetchReply` is imported as a type from `./driveStore.ts` with `FetchLike`.

## Out of scope
Streaming, images, chat history, retries.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

export async function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<string> {
=======

/** Google's own reason from an error reply `{ error: { message } }`, trimmed and cut to 300 characters; '' when there is none. */
async function googleReason(response: FetchReply): Promise<string> {
  let body: unknown
  try {
    body = await response.json()
  } catch {
    return ''
  }
  if (typeof body !== 'object' || body === null || !('error' in body)) return ''
  const error: unknown = body.error
  if (typeof error !== 'object' || error === null || !('message' in error) || typeof error.message !== 'string') return ''
  const message = error.message.trim()
  return message.length > 300 ? message.slice(0, 299) + '…' : message
}

export async function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<string> {
>>>>>>> REPLACE
<<<<<<< SEARCH
      throw new Error(GEMINI_BAD_KEY)
=======
      const reason = await googleReason(response)
      throw new Error(reason === '' ? GEMINI_BAD_KEY : `${GEMINI_BAD_KEY}\nGoogle said: ${reason}`)
>>>>>>> REPLACE
```
