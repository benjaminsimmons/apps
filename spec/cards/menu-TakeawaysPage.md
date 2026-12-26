# menu TakeawaysPage.tsx

**File:** `src/menu/TakeawaysPage.tsx`
**Tests:** `tests/menu-TakeawaysPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/prefs.ts`, `src/menu/takeaways.ts`, `src/menu/myLocation.ts`, `src/menu/TakeawaysView.tsx`

## Purpose
Joins the Takeaways nearby page to Gemini and to the browser's location service ("Menu planner: ask Gemini for
takeaways nearby"). It asks with Google Search grounding, so Gemini looks up real places near the location instead of
answering from memory, and passes the Google sources on to the page (build review round 1).

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { PrefsInput } from './prefs.ts'
import type { GeoLike } from './myLocation.ts'

export interface TakeawaysPageProps {
  /** The household's food preferences (`currentPrefs(data)`). */
  prefs: PrefsInput
  geminiKey: string
  fetchFn: FetchLike
  /** For tests; `browserGeo(window)` when not given. Null means the browser cannot tell where it is. */
  geo?: GeoLike | null
}

export function TakeawaysPage(props: TakeawaysPageProps): JSX.Element
```

## Rules
- **find**: `find` is null when `geminiKey` is `''`. Otherwise it asks `askGeminiSearch(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))` and reads the answer's `text` with `parseTakeawayReply`. When that gives null, it throws `new Error(TAKEAWAY_NOTHING)`. Otherwise it gives `{ places, sources, searches }`, the sources and searches being the answer's own. The same happens when the box holds the position "Use my location" wrote: the prompt tells Gemini so.
- **no-search**: when `askGeminiSearch` rejects with an `Error` whose message starts with `GEMINI_NO_SEARCH`, it throws `new Error(message + '\n' + TAKEAWAY_TRY_MAPS, { cause: e })`, so the person reads that live search is not available on their key and is pointed to the Search on Google Maps link under the message. Any other error passes through as it is, and the view shows it.
- **geo**: the location service is set up once with `useState`: `props.geo` when it is not `undefined`, otherwise `browserGeo(window)`. `locate` is null when that is null, otherwise `() => findHere(geo)`.
- **view**: it renders `<TakeawaysView find={find} locate={locate} />` and nothing else.

## Shape
```tsx
const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<TakeawayFind> => {
  let answer: GeminiSearchAnswer
  try {
    answer = await askGeminiSearch(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
  } catch (e) {
    if (e instanceof Error && e.message.startsWith(GEMINI_NO_SEARCH)) throw new Error(e.message + '\n' + TAKEAWAY_TRY_MAPS, { cause: e })
    throw e
  }
  const places = parseTakeawayReply(answer.text)
  if (places === null) throw new Error(TAKEAWAY_NOTHING)
  return { places, sources: answer.sources, searches: answer.searches }
}
```
Imports: `import { useState, type JSX } from 'react'`, `import type { FetchLike } from '../shared/driveStore.ts'`, `import { GEMINI_NO_SEARCH, askGeminiSearch, type GeminiSearchAnswer } from '../shared/gemini.ts'`, `import type { PrefsInput } from './prefs.ts'`, `import { TAKEAWAY_NOTHING, TAKEAWAY_TRY_MAPS, parseTakeawayReply, takeawayPrompt, type TakeawayFind } from './takeaways.ts'`, `import { browserGeo, findHere, type GeoLike } from './myLocation.ts'`, `import { TakeawaysView } from './TakeawaysView.tsx'`.

## Out of scope
The wording and the boxes (`TakeawaysView.tsx`), the prompt (`takeaways.ts`), the request and its errors (`gemini.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { askGemini } from '../shared/gemini.ts'
=======
import { GEMINI_NO_SEARCH, askGeminiSearch, type GeminiSearchAnswer } from '../shared/gemini.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
import { TAKEAWAY_NOTHING, parseTakeawayReply, takeawayPrompt, type FoodPlace } from './takeaways.ts'
=======
import { TAKEAWAY_NOTHING, TAKEAWAY_TRY_MAPS, parseTakeawayReply, takeawayPrompt, type TakeawayFind } from './takeaways.ts'
>>>>>>> REPLACE
<<<<<<< SEARCH
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<FoodPlace[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    const found = parseTakeawayReply(answer)
    if (found === null) throw new Error(TAKEAWAY_NOTHING)
    return found
=======
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<TakeawayFind> => {
    let answer: GeminiSearchAnswer
    try {
      answer = await askGeminiSearch(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    } catch (e) {
      if (e instanceof Error && e.message.startsWith(GEMINI_NO_SEARCH)) throw new Error(e.message + '\n' + TAKEAWAY_TRY_MAPS, { cause: e })
      throw e
    }
    const places = parseTakeawayReply(answer.text)
    if (places === null) throw new Error(TAKEAWAY_NOTHING)
    return { places, sources: answer.sources, searches: answer.searches }
>>>>>>> REPLACE
```
