# menu TakeawaysPage.tsx

**File:** `src/menu/TakeawaysPage.tsx`
**Tests:** `tests/menu-TakeawaysPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/prefs.ts`, `src/menu/takeaways.ts`, `src/menu/myLocation.ts`, `src/menu/TakeawaysView.tsx`

## Purpose
Joins the Takeaways nearby page to Gemini and to the browser's location service ("Menu planner: ask Gemini for
takeaways nearby").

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
- **find**: `find` is null when `geminiKey` is `''`. Otherwise it asks `askGemini(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))` and reads the answer with `parseTakeawayReply`. When that gives null, it throws `new Error(TAKEAWAY_NOTHING)`. There is no `try`/`catch`: other errors pass through, and the view shows them.
- **geo**: the location service is set up once with `useState`: `props.geo` when it is not `undefined`, otherwise `browserGeo(window)`. `locate` is null when that is null, otherwise `() => findHere(geo)`.
- **view**: it renders `<TakeawaysView find={find} locate={locate} />` and nothing else.

## Shape
```tsx
export function TakeawaysPage(props: TakeawaysPageProps): JSX.Element {
  const { prefs, geminiKey } = props
  const [geo] = useState<GeoLike | null>(() => (props.geo !== undefined ? props.geo : browserGeo(window)))
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<FoodPlace[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    const found = parseTakeawayReply(answer)
    if (found === null) throw new Error(TAKEAWAY_NOTHING)
    return found
  }
  return <TakeawaysView find={find} locate={geo === null ? null : () => findHere(geo)} />
}
```
Imports: `import { useState, type JSX } from 'react'`, `import type { FetchLike } from '../shared/driveStore.ts'`, `import { askGemini } from '../shared/gemini.ts'`, `import type { PrefsInput } from './prefs.ts'`, `import { TAKEAWAY_NOTHING, parseTakeawayReply, takeawayPrompt, type FoodPlace } from './takeaways.ts'`, `import { browserGeo, findHere, type GeoLike } from './myLocation.ts'`, `import { TakeawaysView } from './TakeawaysView.tsx'`.

## Out of scope
The wording and the boxes (`TakeawaysView.tsx`), the prompt (`takeaways.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { PrefsInput } from './prefs.ts'
import { TAKEAWAY_NOTHING, parseTakeawayReply, takeawayPrompt, type FoodPlace } from './takeaways.ts'
import { browserGeo, findHere, type GeoLike } from './myLocation.ts'
import { TakeawaysView } from './TakeawaysView.tsx'

export interface TakeawaysPageProps {
  /** The household's food preferences (`currentPrefs(data)`). */
  prefs: PrefsInput
  geminiKey: string
  fetchFn: FetchLike
  /** For tests; `browserGeo(window)` when not given. Null means the browser cannot tell where it is. */
  geo?: GeoLike | null
}

export function TakeawaysPage(props: TakeawaysPageProps): JSX.Element {
  const { prefs, geminiKey } = props
  const [geo] = useState<GeoLike | null>(() => (props.geo !== undefined ? props.geo : browserGeo(window)))
  const find = geminiKey === '' ? null : async (where: string, wanted: string): Promise<FoodPlace[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, takeawayPrompt(where, wanted, prefs))
    const found = parseTakeawayReply(answer)
    if (found === null) throw new Error(TAKEAWAY_NOTHING)
    return found
  }
  return <TakeawaysView find={find} locate={geo === null ? null : () => findHere(geo)} />
}
```
