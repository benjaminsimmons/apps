# exercise aiContext.ts

**File:** `src/exercise/aiContext.ts`
**Tests:** `tests/exercise-aiContext.test.ts`
**Depends on:** `src/exercise/types.ts`, `src/shared/dates.ts`, `src/shared/AskAiPanel.tsx`

## Purpose
What the Exercise planner offers to share in the "Ask an AI" panel: the plans, the exercises, and recent logs, as JSON
another AI can read against the schema (#321 (Apps: write and improve prompts for other AI, with the app's own context)).

## Interface
```ts
import type { ExerciseData } from './types.ts'
import type { DateString } from '../shared/dates.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

export function exerciseContext(data: ExerciseData, today: DateString): AskAiContext[]
```

## Rules
- **parts**: three parts, in this order, each built only from live records (not `deleted: true`), in the order they are in `data`:
  `My plans` with `JSON.stringify(plans)`; `My exercises` with `JSON.stringify({ types, exercises })`;
  `My logs from the last four weeks` with `JSON.stringify(logs)`, keeping only logs whose `date` is on or after `addDays(today, -27)`.
- **empty**: a part whose list is empty has text `''` (for `My exercises`, when there are no live exercises), so the prompt leaves it out.

## Out of scope
The panel itself, and anything about Gemini.
