import type { FetchLike, FetchReply } from './driveStore.ts'

export const GEMINI_MODEL = 'gemini-3.5-flash-lite'
export const GEMINI_UNREACHABLE = 'Could not reach Gemini. Check your internet connection and try again.'
export const GEMINI_BAD_KEY = 'Gemini did not accept your key. Check it in Settings.'
export const GEMINI_BUSY = 'Gemini is busy, or your free allowance is used up. Try again later.'

/** A file sent with the question: its type, such as `image/png`, and its contents in base64 (no `data:` prefix). */
export interface GeminiFile {
  mimeType: string
  data: string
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

export async function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string, files?: GeminiFile[]): Promise<string> {
  const trimmedKey = apiKey.trim()
  if (!trimmedKey) {
    throw new Error('No Gemini key: add your own key in Settings to use this.')
  }
  
  const url = geminiUrl(model ?? GEMINI_MODEL)
  const headers = {
    'Content-Type': 'application/json',
    'x-goog-api-key': trimmedKey
  }
  const parts = [{ text: prompt }, ...(files ?? []).map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } }))]
  const body = JSON.stringify({ contents: [{ parts }] })
  
  let response: FetchReply
  try {
    response = await fetchFn(url, { method: 'POST', headers, body })
  } catch {
    throw new Error(GEMINI_UNREACHABLE)
  }
  
  if (!response.ok) {
    if ([400, 401, 403].includes(response.status)) {
      const reason = await googleReason(response)
      throw new Error(reason === '' ? GEMINI_BAD_KEY : `${GEMINI_BAD_KEY}\nGoogle said: ${reason}`)
    } else if (response.status === 429) {
      throw new Error(GEMINI_BUSY)
    } else {
      throw new Error(`Gemini error ${response.status}`)
    }
  }
  
  const json = await response.json()
  const text = answerText(json)
  if (text === '') {
    throw new Error('Gemini gave no answer.')
  }
  
  return text
}
