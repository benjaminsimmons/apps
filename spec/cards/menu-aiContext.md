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
  `Our food preferences` with `JSON.stringify(` the first live record of `data.prefs ?? []` `)`;
  `My meals` with `JSON.stringify(meals)`; `This week` with `JSON.stringify(` the first live week `)`.
- **empty**: a part with nothing to share has text `''`, so the prompt leaves it out.

## Out of scope
The panel itself, and anything about Gemini.
