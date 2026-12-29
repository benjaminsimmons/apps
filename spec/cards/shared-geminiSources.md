# shared geminiSources.ts

**File:** `src/shared/geminiSources.ts`
**Tests:** `tests/shared-geminiSources.test.ts`
**Depends on:** `src/shared/replyJson.ts`

## Purpose
Reads the Google sources out of a Gemini reply that was looked up with Google Search: the pages and map places it
used, and what it searched for, so a page can show them beside the answer ("Menu planner: ask Gemini for takeaways
nearby", build review round 1: "Show the Google sources with the results"). Pure.

## Interface
```ts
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
export function groundingOf(body: unknown): GeminiGrounding
/** Google Search for this query, for a person to open. */
export function searchUrl(query: string): string
```

## Rules
- **none**: `groundingOf` gives `{ sources: [], searches: [] }` when the body is not an object, has no `candidates` array, or its first candidate has no `groundingMetadata` object. Read with `isObject` and `textOf` from `./replyJson.ts`, never `any`.
- **sources**: Google sends `groundingMetadata.groundingChunks`, a list of `{ web: { uri, title } }` or `{ maps: { uri, title } }`. Each chunk that `isObject` accepts and has a `web` object (or else a `maps` object) gives a source, in order, up to `SOURCES_MAX`. `uri` is `textOf(found.uri, 2000)`; a chunk is skipped when its uri does not start with `https://` or is the uri of an earlier source. `title` is `textOf(found.title, 100)`, or, when that is empty, the host: the text after `https://` up to the first `/`. Example: `{ web: { uri: 'https://no-title.example.org/page' } }` gives `{ title: 'no-title.example.org', uri: 'https://no-title.example.org/page' }`.
- **searches**: each entry of `groundingMetadata.webSearchQueries`, as `textOf(entry, 200)`, that is not empty and not already in the list, in order, up to `SEARCHES_MAX`.
- **search-url**: `searchUrl(query)` is `GOOGLE_SEARCH` + `encodeURIComponent(query)`. Example: `searchUrl('thai near Newtown')` is `'https://www.google.com/search?q=thai%20near%20Newtown'`.

## Out of scope
Asking Gemini (`gemini.ts`), the search suggestions block Google sends as ready-made web page code (`searchEntryPoint`;
the app shows its own links to the same searches instead), which part of the answer each source supports.

## Exact code
Tested in a scratch copy; the runner applies it.

```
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
```
