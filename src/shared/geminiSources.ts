import { isObject, textOf } from './replyJson.ts'

/** A web page or map place Google Search found for Gemini's answer. */
export interface GeminiSource {
  title: string
  uri: string
}

/** What Google Search gave Gemini: the pages and places it used, and what it searched for. */
export interface GeminiGrounding {
  sources: GeminiSource[]
  searches: string[]
}

export const SOURCES_MAX = 10
export const SEARCHES_MAX = 5
export const GOOGLE_SEARCH = 'https://www.google.com/search?q='

/** The first candidate's grounding, read from Gemini's reply JSON; empty lists when there is none. */
export function groundingOf(body: unknown): GeminiGrounding {
  const none: GeminiGrounding = { sources: [], searches: [] }
  if (!isObject(body) || !Array.isArray(body.candidates)) return none
  const first: unknown = body.candidates[0]
  if (!isObject(first) || !isObject(first.groundingMetadata)) return none
  const meta = first.groundingMetadata
  const sources: GeminiSource[] = []
  for (const chunk of Array.isArray(meta.groundingChunks) ? (meta.groundingChunks as unknown[]) : []) {
    if (sources.length === SOURCES_MAX) break
    if (!isObject(chunk)) continue
    const found = isObject(chunk.web) ? chunk.web : isObject(chunk.maps) ? chunk.maps : null
    if (found === null) continue
    const uri = textOf(found.uri, 2000)
    if (!uri.startsWith('https://') || sources.some((s) => s.uri === uri)) continue
    const title = textOf(found.title, 100)
    sources.push({ title: title !== '' ? title : uri.slice('https://'.length).split('/')[0], uri })
  }
  const searches: string[] = []
  for (const query of Array.isArray(meta.webSearchQueries) ? (meta.webSearchQueries as unknown[]) : []) {
    if (searches.length === SEARCHES_MAX) break
    const text = textOf(query, 200)
    if (text !== '' && !searches.includes(text)) searches.push(text)
  }
  return { sources, searches }
}

/** Google Search for this query, for a person to open. */
export function searchUrl(query: string): string {
  return GOOGLE_SEARCH + encodeURIComponent(query)
}
