# menu speechAi.ts

**File:** `src/menu/speechAi.ts`
**Tests:** `tests/menu-speechAi.test.ts`
**Depends on:** `src/planner/dates.ts`, `src/menu/types.ts`, `src/menu/phrase.ts`

## Purpose
The optional Gemini step, for words the code could not read: the question asked about what was said, and
reading Gemini's answer back into items and dates. The dates are then matched and saved exactly like the code's own.

## Interface
```ts
import type { SpokenDate } from './phrase.ts'
import type { DateString } from './types.ts'

export const DATES_NOTHING = 'Gemini could not find any dates in that. Try again with one food and its date at a time.'

export function datesPrompt(text: string, names: string[], today: DateString): string
export function parseDatesReply(reply: string): SpokenDate[] | null
```

## Rules
- **prompt**: `datesPrompt(text, names, today)` is these lines joined with `\n`: `Someone read out the best-before dates on food in their fridge. Today is ` + today + `.`, `Reply with only a JSON array, no other text. Give one object per food that has a date: {"item": the food as they said it, "date": the best-before date as YYYY-MM-DD}.`, `Leave out any food without a date.`, `The foods they bought this week: ` + names joined with `, ` + `.`, `What they said:`, then `text` trimmed.
- **find-json**: `parseDatesReply(reply)` reads the text from the first `[` to the last `]` (so code fences or words around it do not matter) with `JSON.parse`; when there is no such part, it is not JSON, or it is not an array, it returns `null`.
- **entries**: it keeps each entry that is an object with a string `item` that is not blank once trimmed, and a string `date` that passes `isValidDate`, as `{ item: item.trim().toLowerCase(), date }`, in order. Other entries are skipped and other keys ignored.
- **empty**: when no entry is kept, it returns `null`.
- **no-any**: never write `any`: read the parsed value as `unknown` and narrow it with `typeof`, `Array.isArray` and `'item' in entry`.

## Out of scope
Calling Gemini (the page uses `askGemini` from `src/shared/gemini.ts`), matching items to ingredients.
