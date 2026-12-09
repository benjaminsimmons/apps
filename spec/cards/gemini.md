# gemini.ts

**File:** `src/shared/gemini.ts`
**Tests:** `tests/gemini.test.ts`
**Depends on:** `src/shared/driveStore.ts`

## Purpose
Asks Google's Gemini model a question with the user's own key, for the optional AI helpers in the apps.
Every app works without it; this is only called when the user has added a key.

## Interface
```ts
import type { FetchLike } from './driveStore.ts'

export const GEMINI_MODEL = 'gemini-2.5-flash'

export function geminiUrl(model: string): string
export function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<string>
```

## Rules
- **url**: `geminiUrl('m1')` is `'https://generativelanguage.googleapis.com/v1beta/models/m1:generateContent'`.
- **no-key**: when `apiKey` is empty or only spaces, `askGemini` rejects with an `Error` whose message is `'No Gemini key: add your own key in Settings to use this.'` and sends nothing.
- **request**: it sends one request to `geminiUrl(model)` (default model `GEMINI_MODEL`) with method `'POST'`, headers `Content-Type` `'application/json'` and `x-goog-api-key` set to the trimmed key, and the body `JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })`.
- **answer**: it resolves to the text of every part of the first candidate joined with no separator. The reply's JSON looks like `{ candidates: [{ content: { parts: [{ text: 'Hel' }, { text: 'lo' }] } }] }`, which gives `'Hello'`.
- **http-error**: when the reply has `ok` false, it rejects with an `Error` whose message is `'Gemini error '` followed by the status. Example: `'Gemini error 429'`.
- **no-answer**: when the reply has no candidates or no text parts, it rejects with an `Error` whose message is `'Gemini gave no answer.'`. Check the reply's shape with `typeof` and `Array.isArray`; do not use `any`.

## Out of scope
Streaming, images, chat history, retries.
