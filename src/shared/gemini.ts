import type { FetchLike, FetchReply } from './driveStore.ts'
import { groundingOf, type GeminiGrounding } from './geminiSources.ts'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_UNREACHABLE = 'Could not reach Gemini. Check your internet connection and try again.'
export const GEMINI_BAD_KEY = 'Gemini did not accept your key. Check it in Settings.'
export const GEMINI_BUSY = 'Gemini is busy, or your free allowance is used up. Try again later.'
export const GEMINI_NO_SEARCH = 'Live Google search is not available on your Gemini key, so Gemini cannot look things up just now.'

/** A free key can be refused live search with the same reply as a key that has used its allowance, so this names both. */
export const GEMINI_SEARCH_LIMIT = 'Google did not let Gemini search. Most free keys do not include live Google search, so trying again may not help; on a paid key, the allowance may be used up for now.'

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
    } else if (response.status === 429 && search) {
      const reason = await googleReason(response)
      throw new Error(reason === '' ? GEMINI_SEARCH_LIMIT : `${GEMINI_SEARCH_LIMIT}\nGoogle said: ${reason}`)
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
