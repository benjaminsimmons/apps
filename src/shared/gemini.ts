import type { FetchLike } from './driveStore.ts'

export const GEMINI_MODEL = 'gemini-2.5-flash'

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

export async function askGemini(fetchFn: FetchLike, apiKey: string, prompt: string, model?: string): Promise<string> {
  const trimmedKey = apiKey.trim()
  if (trimmedKey === '') {
    throw new Error('No Gemini key: add your own key in Settings to use this.')
  }
  
  const url = geminiUrl(model ?? GEMINI_MODEL)
  const body = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
  
  const response = await fetchFn(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': trimmedKey
    },
    body
  })
  
  if (!response.ok) {
    throw new Error(`Gemini error ${response.status}`)
  }
  
  const json = await response.json()
  const text = answerText(json)
  
  if (text === '') {
    throw new Error('Gemini gave no answer.')
  }
  
  return text
}
