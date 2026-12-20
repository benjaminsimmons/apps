# menu DatesPage.tsx

**File:** `src/menu/DatesPage.tsx`
**Tests:** `tests/menu-DatesPage.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/shared/gemini.ts`, `src/menu/types.ts`, `src/menu/actions.ts`, `src/menu/phrase.ts`, `src/menu/speech.ts`, `src/menu/speechAi.ts`, `src/menu/views.ts`, `src/menu/DatesView.tsx`

## Purpose
Menu planner's best-before dates page: it joins `DatesView` to the week's foods, the actions and Gemini.

## Interface
```ts
export interface DatesPageProps {
  data: MenuData
  today: string
  actions: MenuActions
  /** The browser's listening, or null when it cannot listen. */
  listener: Listener | null
  geminiKey: string
  fetchFn: FetchLike
}

export function DatesPage(props: DatesPageProps): JSX.Element
```

## Rules
- **record**: dates read from the words are saved with `actions.recordDates`.
- **gemini**: `readWithAi`: with no Gemini key it is null; otherwise it asks Gemini and throws `new Error(DATES_NOTHING)` when the answer holds nothing usable. No `try`/`catch`: other errors pass through, and the view shows them. The prompt holds the names of `weekItems(data)` and `today`.
- **listener**: the listener comes from `MenuApp.tsx`, which makes it once.

## Out of scope
Reading dates from words, which is in `phrase.ts`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import { askGemini } from '../shared/gemini.ts'
import type { MenuData } from './types.ts'
import type { MenuActions } from './actions.ts'
import type { SpokenDate } from './phrase.ts'
import type { Listener } from './speech.ts'
import { DATES_NOTHING, datesPrompt, parseDatesReply } from './speechAi.ts'
import { weekItems } from './views.ts'
import { DatesView } from './DatesView.tsx'

export interface DatesPageProps {
  data: MenuData
  today: string
  actions: MenuActions
  /** The browser's listening, or null when it cannot listen. */
  listener: Listener | null
  geminiKey: string
  fetchFn: FetchLike
}

/** Menu planner's page for saying or typing best-before dates. */
export function DatesPage(props: DatesPageProps): JSX.Element {
  const { data, today, geminiKey } = props
  const items = weekItems(data)
  const readWithAi = geminiKey === '' ? null : async (text: string): Promise<SpokenDate[]> => {
    const answer = await askGemini(props.fetchFn, geminiKey, datesPrompt(text, items.map((i) => i.name), today))
    const found = parseDatesReply(answer)
    if (found === null) throw new Error(DATES_NOTHING)
    return found
  }
  return <DatesView items={items} listener={props.listener} readWithAi={readWithAi} today={today} onRecord={props.actions.recordDates} />
}
```
