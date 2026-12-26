# gemini.ts

**File:** `src/shared/gemini.ts`
**Tests:** `tests/gemini.test.ts`, `tests/gemini-files.test.ts`, `tests/gemini-search.test.ts`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/geminiSources.ts`

## Purpose
Asks Google's Gemini model a question with the user's own key, for the optional AI helpers in the apps, with files such as
screenshots and PDFs sent alongside when a helper has them. A helper that needs real, current facts, such as places
nearby, asks with Google Search grounding instead, so Gemini looks them up live and names its sources ("Menu planner:
ask Gemini for takeaways nearby", build review round 1). Every app works without it; this is only called when the user has added a key.

## Interface
```ts
import type { FetchLike, FetchReply } from './driveStore.ts'
import type { GeminiGrounding } from './geminiSources.ts'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_UNREACHABLE = 'Could not reach Gemini. Check your internet connection and try again.'
export const GEMINI_BAD_KEY = 'Gemini did not accept your key. Check it in Settings.'
export const GEMINI_BUSY = 'Gemini is busy, or your free allowance is used up. Try again later.'
export const GEMINI_NO_SEARCH = 'Live Google search is not available on your Gemini key, so Gemini cannot look things up just now.'

/** A file sent with the question: its type, such as `image/png`, and its contents in base64 (no `data:` prefix). */
export interface GeminiFile {
  mimeType: string
  data: string
}

/** Gemini's answer to a question it looked up with Google Search, and the sources it used. */
export interface GeminiSearchAnswer extends GeminiGrounding {
  text: string
}

export function geminiUrl(model: string): string
export function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string, files?: GeminiFile[]): Promise<string>
/** Asks with Google Search grounding, so Gemini looks the question up live instead of answering from memory. */
export function askGeminiSearch(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<GeminiSearchAnswer>
```

## Rules
- **url**: `geminiUrl('m1')` is `'https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent'`.
- **no-key**: when `apiKey` is empty or only spaces, `askGemini` rejects with an `Error` whose message is `'No Gemini key: add your own key in Settings to use this.'` and sends nothing.
- **request**: it sends one request to `geminiUrl(model)` (default model `GEMINI_MODEL`) with method `'POST'`, headers `Content-Type` `'application/json'` and `x-goog-api-key` set to the trimmed key, and the body `JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })` when there are no files.
- **files** ("Planner: a readiness check with Gemini before Start work, in place of the spec card draft"): each file in `files` is one more part after the question, in order, written `{ inlineData: { mimeType: file.mimeType, data: file.data } }` with the keys in that order. Example: `askGemini(f, 'k', 'Is it ready?', undefined, [{ mimeType: 'image/png', data: 'iVBOR' }])` sends `JSON.stringify({ contents: [{ parts: [{ text: 'Is it ready?' }, { inlineData: { mimeType: 'image/png', data: 'iVBOR' } }] }] })`. With `files` left out or empty, the body is exactly the one in **request**.
- **answer**: it resolves to the text of every part of the first candidate joined with no separator. The reply's JSON looks like `{ candidates: [{ content: { parts: [{ text: 'Hel' }, { text: 'lo' }] } }] }`, which gives `'Hello'`.
- **unreachable**: when `fetchFn` itself rejects (no internet, for example), `askGemini` rejects with `new Error(GEMINI_UNREACHABLE)`, never the browser's own words such as `Failed to fetch`.
- **http-error**: when the reply has `ok` false, it rejects with an `Error` whose message is `GEMINI_BAD_KEY` for status 400, 401 or 403; `GEMINI_BUSY` for 429; and otherwise `'Gemini error '` followed by the status (example: `'Gemini error 500'`).
- **google-reason**: for status 400, 401 or 403, it also reads the reply's JSON, which Google sends as `{ error: { code, message, status } }`. When `error.message` is a string that is not empty once trimmed, the `Error`'s message is `GEMINI_BAD_KEY`, a line break (`'\n'`), `'Google said: '` and the trimmed message, so the user sees Google's own reason (such as `'User location is not supported for the API use.'`) on its own line under ours. A message longer than 300 characters is cut to its first 299 followed by `'…'`. When the reply has no such message, or its JSON cannot be read (`json()` rejects), the message is `GEMINI_BAD_KEY` alone. Read it with `typeof` checks in a small helper `googleReason(response: FetchReply): Promise<string>` that returns `''` when there is none; never `any`. Other statuses keep their own words.
- **no-answer**: when the reply has no candidates or no text parts, it rejects with an `Error` whose message is `'Gemini gave no answer.'`. Check the reply's shape with `typeof` and `Array.isArray`; do not use `any`.
- **one-sender**: both `askGemini` and `askGeminiSearch` send through one private helper, `send(fetchFn, apiKey, model, request, search)`, which checks the key, sends `JSON.stringify(request)` as in **request**, turns failures into the errors above and gives the reply's JSON. Neither copies those steps.
- **search-request**: `askGeminiSearch` follows **no-key**, **request**, **unreachable**, **http-error** and **no-answer**, with the body `JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }] })`. Example: `askGeminiSearch(f, 'k', 'Find Thai')` sends `{"contents":[{"parts":[{"text":"Find Thai"}]}],"tools":[{"google_search":{}}]}`.
- **search-answer**: it resolves to `{ text, ...groundingOf(json) }`: the answer as in **answer**, with the sources and searches from `groundingOf` in `./geminiSources.ts`. A reply with no grounding gives empty `sources` and `searches`.
- **search-unavailable**: for `askGeminiSearch` only, a status 400 or 403 whose Google reason (**google-reason**) is not empty and does not contain `API key` (any case) means the key or model cannot use live search: the message is `GEMINI_NO_SEARCH`, `'\n'`, `'Google said: '` and the reason. Example: 400 with `'Search Grounding is not supported.'` gives `GEMINI_NO_SEARCH + '\nGoogle said: Search Grounding is not supported.'`. Status 401, a 400 or 403 with no reason, and a reason that names the API key keep **google-reason**'s `GEMINI_BAD_KEY` messages; 429 stays `GEMINI_BUSY`. `askGemini` never gives `GEMINI_NO_SEARCH`.

## Shape
The parts of the request:
```ts
const parts = [{ text: prompt }, ...(files ?? []).map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } }))]
const body = JSON.stringify({ contents: [{ parts }] })
```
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
Grounding with Google Maps (fewer models and keys offer it than Google Search), files with a search, streaming, chat history, retries, Google's separate file upload service (files go inline in the request; which files and how many bytes is `src/shared/geminiFiles.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { FetchLike, FetchReply } from './driveStore.ts'
import { groundingOf, type GeminiGrounding } from './geminiSources.ts'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_UNREACHABLE = 'Could not reach Gemini. Check your internet connection and try again.'
export const GEMINI_BAD_KEY = 'Gemini did not accept your key. Check it in Settings.'
export const GEMINI_BUSY = 'Gemini is busy, or your free allowance is used up. Try again later.'
export const GEMINI_NO_SEARCH = 'Live Google search is not available on your Gemini key, so Gemini cannot look things up just now.'

/** A file sent with the question: its type, such as `image/png`, and its contents in base64 (no `data:` prefix). */
export interface GeminiFile {
  mimeType: string
  data: string
}

/** Gemini's answer to a question it looked up with Google Search, and the sources it used. */
export interface GeminiSearchAnswer extends GeminiGrounding {
  text: string
}

export function geminiUrl(model: string): string {
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`
}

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

/** Sends one request and gives the reply's JSON. With `search`, a refusal that is not about the key means the key has no live search. */
async function send(fetchFn: FetchLike, apiKey: string, model: string | undefined, request: object, search: boolean): Promise<unknown> {
  const trimmedKey = apiKey.trim()
  if (!trimmedKey) {
    throw new Error('No Gemini key: add your own key in Settings to use this.')
  }

  const url = geminiUrl(model ?? GEMINI_MODEL)
  const headers = {
    'Content-Type': 'application/json',
    'x-goog-api-key': trimmedKey
  }
  const body = JSON.stringify(request)

  let response: FetchReply
  try {
    response = await fetchFn(url, { method: 'POST', headers, body })
  } catch {
    throw new Error(GEMINI_UNREACHABLE)
  }

  if (!response.ok) {
    if ([400, 401, 403].includes(response.status)) {
      const reason = await googleReason(response)
      if (search && response.status !== 401 && reason !== '' && !/api key/i.test(reason)) {
        throw new Error(`${GEMINI_NO_SEARCH}\nGoogle said: ${reason}`)
      }
      throw new Error(reason === '' ? GEMINI_BAD_KEY : `${GEMINI_BAD_KEY}\nGoogle said: ${reason}`)
    } else if (response.status === 429) {
      throw new Error(GEMINI_BUSY)
    } else {
      throw new Error(`Gemini error ${response.status}`)
    }
  }

  return response.json()
}

export async function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string, files?: GeminiFile[]): Promise<string> {
  const parts = [{ text: prompt }, ...(files ?? []).map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } }))]
  const text = answerText(await send(fetchFn, apiKey, model, { contents: [{ parts }] }, false))
  if (text === '') {
    throw new Error('Gemini gave no answer.')
  }
  return text
}

/** Asks with Google Search grounding, so Gemini looks the question up live instead of answering from memory. */
export async function askGeminiSearch(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<GeminiSearchAnswer> {
  const json = await send(fetchFn, apiKey, model, { contents: [{ parts: [{ text: prompt }] }], tools: [{ google_search: {} }] }, true)
  const text = answerText(json)
  if (text === '') {
    throw new Error('Gemini gave no answer.')
  }
  return { text, ...groundingOf(json) }
}
```
