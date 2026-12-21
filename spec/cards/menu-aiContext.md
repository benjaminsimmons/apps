# menu aiContext.ts

**File:** `src/menu/aiContext.ts`
**Tests:** `tests/menu-aiContext.test.ts`
**Depends on:** `src/menu/types.ts`, `src/shared/AskAiPanel.tsx`

## Purpose
What the Menu planner offers to share in the "Ask an AI" panel: food preferences, the meals and this week, as JSON
another AI can read against the schema (#321 (Apps: write and improve prompts for other AI, with the app's own context)).

## Interface
```ts
import type { MenuData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

export function menuContext(data: MenuData): AskAiContext[]
```

## Rules
- **parts**: three parts, in this order, each built only from live records (not `deleted: true`), in the order they are in `data`:
  `Our food preferences` with `JSON.stringify(` the first live record of `data.prefs ?? []` `)`, then, on its own line, `Our preferences, in our own words: <text>` for the first live record of `data.likes ?? []` whose text is not blank (either line left out when there is none, so the text is `''` when both are);
  `My meals` with `JSON.stringify(meals)`; `This week` with `JSON.stringify(` the first live week `)`.
- **empty**: a part with nothing to share has text `''`, so the prompt leaves it out.

## Out of scope
The panel itself, and anything about Gemini.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  const prefsText = prefsPart ? JSON.stringify(prefsPart) : ''
=======
  const likesPart = data.likes?.find(l => !l.deleted && l.text.trim() !== '')
  const prefsLines = [prefsPart ? JSON.stringify(prefsPart) : '', likesPart ? 'Our preferences, in our own words: ' + likesPart.text : '']
  const prefsText = prefsLines.filter(line => line !== '').join('\n')
>>>>>>> REPLACE
```
