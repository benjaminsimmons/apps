# shared aiLog.ts

**File:** `src/shared/aiLog.ts`
**Tests:** `tests/shared-aiLog.test.ts`
**Depends on:** `src/shared/driveStore.ts`

## Purpose
"Apps: an AI usage log of what was sent to and received from Gemini, with token counts and cost estimates": wraps the apps' fetch so every
call to Gemini is also kept in this browser (localStorage), capped, with what was sent, what came back and Google's token counts.
Nothing in it is ever sent anywhere.

## Interface
```ts
import type { FetchLike } from './driveStore.ts'

export interface AiCall { at: string; app: string; model: string; sent: string; received: string; status: number; inputTokens: number | null; outputTokens: number | null }
export interface LogStore { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void }
export const AI_LOG_MAX = 200
export const AI_LOG_TEXT = 4000
export const PRICE_IN = 0.1
export const PRICE_OUT = 0.4
export function readAiLog(store: LogStore, key: string): AiCall[]
export function clearAiLog(store: LogStore, key: string): void
export function loggingFetch(fetchFn: FetchLike, store: LogStore, key: string, now: () => Date, app: () => string): FetchLike
export function costOf(call: AiCall): number
export function aiTotals(calls: AiCall[]): { calls: number; inputTokens: number; outputTokens: number; cost: number }
```

## Rules
- **pass-through**: a URL not starting `https://generativelanguage.googleapis.com/` goes straight to `fetchFn`, unlogged.
- **log**: for a Gemini call, the reply's JSON is read once and the returned reply's `json()` gives it again (or throws the same error), so callers read it as before. The entry: `at` the time sent, `app` from `app()` (`home` when empty), `model` from `/models/<model>:` in the URL, `sent` the text parts of the request's first content joined (a part that is not text is `[file]`), `received` Google's `error.message` when there is one, else the first candidate's text, `status` the reply's, `inputTokens` `usageMetadata.promptTokenCount` and `outputTokens` `candidatesTokenCount` plus `thoughtsTokenCount`; both null when there is no `usageMetadata`.
- **unreachable**: when `fetchFn` rejects, the entry has `status` 0, `received` `Could not reach Gemini.`, no tokens, and the error is thrown on unchanged.
- **cap**: newest first, at most `AI_LOG_MAX` entries; `sent` and `received` cut to `AI_LOG_TEXT` characters.
- **safe**: a missing, broken or partly wrong log reads as the entries that fit `AiCall`; a store that throws on saving never breaks the call.
- **cost**: `costOf` is input tokens × `PRICE_IN` plus output tokens × `PRICE_OUT`, per million, in US dollars (an estimate at Google's paid prices); `aiTotals` adds up calls, tokens and cost.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { FetchLike, FetchReply } from './driveStore.ts'

/** One call to Gemini, as kept in this browser's AI usage log. */
export interface AiCall {
  /** ISO time the call was sent. */
  at: string
  /** The app it came from, such as `planner`. */
  app: string
  model: string
  /** The words sent, cut to `AI_LOG_TEXT` characters. */
  sent: string
  /** Gemini's answer or Google's refusal, cut the same way. */
  received: string
  /** The reply's status; 0 when Gemini could not be reached. */
  status: number
  /** Tokens Google counted for the words sent, and for the answer (with any thinking); null when it gave none. */
  inputTokens: number | null
  outputTokens: number | null
}

export interface LogStore {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const AI_LOG_MAX = 200
export const AI_LOG_TEXT = 4000
/** Estimated paid prices in US dollars per million tokens. On Google's free allowance nothing is paid. */
export const PRICE_IN = 0.1
export const PRICE_OUT = 0.4

const GEMINI = 'https://generativelanguage.googleapis.com/'

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const cut = (text: string) => text.slice(0, AI_LOG_TEXT)

/** The text parts of the first content or candidate, joined; a part that is not text (a picture) shows as [file]. */
function partsText(items: unknown): string {
  if (!Array.isArray(items) || !isRecord(items[0])) return ''
  const holder: unknown = 'content' in items[0] ? items[0].content : items[0]
  if (!isRecord(holder) || !Array.isArray(holder.parts)) return ''
  return (holder.parts as unknown[]).map((p) => (isRecord(p) && typeof p.text === 'string' ? p.text : '[file]')).join('')
}

function sentText(body: string | undefined): string {
  try {
    const parsed: unknown = JSON.parse(body ?? '')
    return isRecord(parsed) ? partsText(parsed.contents) : ''
  } catch {
    return ''
  }
}

function count(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0
}

function readReply(body: unknown): Pick<AiCall, 'received' | 'inputTokens' | 'outputTokens'> {
  if (!isRecord(body)) return { received: '', inputTokens: null, outputTokens: null }
  const error = isRecord(body.error) && typeof body.error.message === 'string' ? body.error.message : ''
  const usage = isRecord(body.usageMetadata) ? body.usageMetadata : null
  return {
    received: error !== '' ? error : partsText(body.candidates),
    inputTokens: usage ? count(usage.promptTokenCount) : null,
    outputTokens: usage ? count(usage.candidatesTokenCount) + count(usage.thoughtsTokenCount) : null,
  }
}

function isCall(v: unknown): v is AiCall {
  return isRecord(v) && ['at', 'app', 'model', 'sent', 'received'].every((k) => typeof v[k] === 'string') && typeof v.status === 'number'
    && (v.inputTokens === null || typeof v.inputTokens === 'number') && (v.outputTokens === null || typeof v.outputTokens === 'number')
}

/** The log, newest first; empty when there is none or it cannot be read. */
export function readAiLog(store: LogStore, key: string): AiCall[] {
  try {
    const parsed: unknown = JSON.parse(store.getItem(key) ?? '[]')
    return Array.isArray(parsed) ? parsed.filter(isCall) : []
  } catch {
    return []
  }
}

export function clearAiLog(store: LogStore, key: string): void {
  store.removeItem(key)
}

function keep(store: LogStore, key: string, call: AiCall): void {
  try {
    store.setItem(key, JSON.stringify([call, ...readAiLog(store, key)].slice(0, AI_LOG_MAX)))
  } catch {
    // A full browser never stops the call itself.
  }
}

/** `fetchFn` that also logs every call to Gemini in this browser; other addresses pass straight through. The reply reads exactly as before. */
export function loggingFetch(fetchFn: FetchLike, store: LogStore, key: string, now: () => Date, app: () => string): FetchLike {
  return async (url, init) => {
    if (!url.startsWith(GEMINI)) return fetchFn(url, init)
    const base = { at: now().toISOString(), app: app() || 'home', model: /\/models\/([^:/]+)/.exec(url)?.[1] ?? '', sent: cut(sentText(init?.body)) }
    let response: FetchReply
    try {
      response = await fetchFn(url, init)
    } catch (e) {
      keep(store, key, { ...base, received: 'Could not reach Gemini.', status: 0, inputTokens: null, outputTokens: null })
      throw e
    }
    let body: unknown = null
    let readError: unknown = null
    try {
      body = await response.json()
    } catch (e) {
      readError = e
    }
    const got = readReply(body)
    keep(store, key, { ...base, ...got, received: cut(got.received), status: response.status })
    return {
      ok: response.ok,
      status: response.status,
      json: async () => { if (readError !== null) throw readError; return body },
      text: async () => (readError !== null ? '' : JSON.stringify(body)),
    }
  }
}

/** The estimated cost of one call in US dollars, at `PRICE_IN` and `PRICE_OUT` per million tokens. */
export function costOf(call: AiCall): number {
  return ((call.inputTokens ?? 0) * PRICE_IN + (call.outputTokens ?? 0) * PRICE_OUT) / 1_000_000
}

export function aiTotals(calls: AiCall[]): { calls: number; inputTokens: number; outputTokens: number; cost: number } {
  return calls.reduce((t, c) => ({ calls: t.calls + 1, inputTokens: t.inputTokens + (c.inputTokens ?? 0), outputTokens: t.outputTokens + (c.outputTokens ?? 0), cost: t.cost + costOf(c) }),
    { calls: 0, inputTokens: 0, outputTokens: 0, cost: 0 })
}
```
