# planner suggestCard.ts

**File:** `src/planner/suggestCard.ts`
**Tests:** `tests/planner-suggestCard.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/suggest.ts`

## Purpose
"Planner: draft a spec card with Gemini from a task": writes the question that asks Gemini (the user's own key) to draft a spec card
in the shape of `spec/TEMPLATE.md`, and reads the card out of its answer, for Ben to edit in the task's notes.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'

export const CARD_HEADING = '## Spec card'
export const CARD_TEMPLATE: string
export function cardPrompt(task: Task, data: PlannerData): string
export function parseCard(answer: string): string | null
```

## Rules
- **template**: `CARD_TEMPLATE` is exactly `spec/TEMPLATE.md` up to (not including) its `## Exact code` section, trailing space trimmed; the test reads the file, so the two cannot drift. Written as an array of lines joined with `\n`.
- **prompt**: `Draft a spec card for this task, for a developer to edit: the one source file that would do it.`, `Reply with the card only, as Markdown, in exactly this shape:`, `CARD_TEMPLATE`, `Write each rule as "- **rule-slug**: one behaviour". Leave out Shape when it adds nothing, and never write an "Exact code" section.`, then the task's details: the lines `stepsPrompt(task, data, false)` gives after its first two. Joined with `\n`.
- **parse**: the card starts at the answer's first line beginning `# `; when a fence (three backticks) opens before that line, it ends at the answer's last fence, so code blocks inside the card are kept. Trimmed; over 3000 characters it is cut to 2999 and `…`. Null when no line begins `# `.
- **heading**: an accepted card goes in the notes under `CARD_HEADING`.

## Exact code
Tested in a scratch copy; the runner applies it.

````
import type { PlannerData, Task } from './types.ts'
import { stepsPrompt } from './suggest.ts'

/** The heading the accepted card goes under, at the end of the task's notes. */
export const CARD_HEADING = '## Spec card'

/** The shape of a card: spec/TEMPLATE.md without its Exact code section (a test keeps the two the same). */
export const CARD_TEMPLATE = [
  '# <file name>',
  '',
  '**File:** `src/<folder>/<file>.ts` (or `.tsx` for a React component)',
  '**Tests:** `tests/<file>.test.ts` (or `.test.tsx`), or `none`',
  '**Depends on:** `src/lib/types.ts` (direct imports only), or `none`',
  '',
  '## Purpose',
  '<One or two sentences: what this file is for, in words a person can read.>',
  '',
  '## Interface',
  '```ts',
  'import type { <Type> } from \'../lib/types.ts\'',
  '',
  'export function <name>(<args>): <ReturnType>',
  '```',
  '',
  '## Rules',
  '- **<rule-slug>**: <one behaviour>. Example (when the result is not plain): `<call>` gives `<result>`.',
  '- **<rule-slug>**: <one behaviour, with exact text, messages or class names>. Example: ...',
  '',
  '## Shape',
  '<Optional. A skeleton with one member written out in full, or a page\'s element skeleton.>',
  '',
  '## Out of scope',
  '<What not to build.>',
].join('\n')

/** The question for "Draft a spec card with Gemini": the template, then the task's details as "Suggest steps" sends them. */
export function cardPrompt(task: Task, data: PlannerData): string {
  return [
    'Draft a spec card for this task, for a developer to edit: the one source file that would do it.',
    'Reply with the card only, as Markdown, in exactly this shape:',
    CARD_TEMPLATE,
    'Write each rule as "- **rule-slug**: one behaviour". Leave out Shape when it adds nothing, and never write an "Exact code" section.',
    ...stepsPrompt(task, data, false).split('\n').slice(2),
  ].join('\n')
}

/** The card in Gemini's answer, from its first "# " line; when a fence opens before that line, up to the last fence. Cut to 3000 characters; null when there is no "# " line. */
export function parseCard(answer: string): string | null {
  const text = answer.trim()
  const start = text.startsWith('# ') ? 0 : text.indexOf('\n# ') + 1
  if (start === 0 && !text.startsWith('# ')) return null
  const end = text.lastIndexOf('```')
  const wrapped = text.slice(0, start).includes('```') && end > start
  const card = text.slice(start, wrapped ? end : text.length).trim()
  return card.length > 3000 ? card.slice(0, 2999) + '…' : card
}
````
