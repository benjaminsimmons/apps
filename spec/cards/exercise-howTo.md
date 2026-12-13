# exercise howTo.ts

**File:** `src/exercise/howTo.ts`
**Tests:** `tests/exercise-howTo.test.ts`
**Depends on:** `src/exercise/types.ts`

## Purpose
What the app asks Gemini when someone wants help writing how to do an exercise, and how the reply is turned into
the exercise's "How to do it" text: three to five lines of steps, then a form tip, the common mistake, an easier
and a harder version, the same layout as the starter exercises. Part of #263 (Exercise planner: how-to
descriptions, filled in by Gemini).

## Interface
```ts
import type { Measure } from './types.ts'

export const HOWTO_NOTHING = 'Gemini did not write a how-to for this. Try again, or write it yourself.'
/** The most lines kept from Gemini's reply. */
export const HOWTO_LINES = 12

export function howToPrompt(name: string, typeName: string, measures: Measure[]): string
/** The reply as how-to text, one line per sentence; `''` when there is nothing usable. */
export function parseHowTo(reply: string): string
```

## Rules
- **prompt**: `howToPrompt` gives exactly the lines in the Shape joined with `'\n'`. The last line is `The exercise: ` and the trimmed name; when `typeName` is not `''` it is followed by ` (` + `typeName`, then, when `measures` is not empty, `, counted in ` + `measures.join(' and ')`, then `)`.
- **clean**: `parseHowTo` splits the reply on line breaks (`\r\n` or `\n`) and, from each line, trims it, removes every `**` and `__` (first, so `**Tip:**` is not taken for a list mark), then removes a leading list mark (`-`, `*`, `•`, or a number followed by `.` or `)`, with the spaces after it) and a leading run of `#` with the spaces after it, then trims again.
- **drop**: empty lines are dropped and at most the first `HOWTO_LINES` are kept, joined with `'\n'`.
- **unknown**: when what is left is exactly one line that reads `UNKNOWN` (in any case), or nothing is left, `parseHowTo` gives `''`.

## Shape
The whole file, exactly:
```ts
import type { Measure } from './types.ts'

export const HOWTO_NOTHING = 'Gemini did not write a how-to for this. Try again, or write it yourself.'
/** The most lines kept from Gemini's reply. */
export const HOWTO_LINES = 12

export function howToPrompt(name: string, typeName: string, measures: Measure[]): string {
  let exercise = 'The exercise: ' + name.trim()
  if (typeName !== '') {
    exercise += ' (' + typeName
    if (measures.length > 0) exercise += ', counted in ' + measures.join(' and ')
    exercise += ')'
  }
  return [
    'Explain how to do one exercise safely and well, for an adult who may be a beginner, with little or no equipment.',
    'Reply with plain text only: no markdown, no headings, no bullets and no numbering. Write one short sentence per line, in this order:',
    '3 to 5 lines of steps: how to start, how to move, and how to finish;',
    'one line starting "Tip: " about good form or breathing;',
    'one line starting "Avoid: " with the most common mistake;',
    'one line starting "Easier: " with a gentler version;',
    'one line starting "Harder: " with a harder version.',
    'If you do not know this exercise, reply with only the word UNKNOWN.',
    exercise,
  ].join('\n')
}

export function parseHowTo(reply: string): string {
  const lines = reply
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replaceAll('**', '')
        .replaceAll('__', '')
        .replace(/^(?:[-*•]|\d+[.)])\s*/, '')
        .replace(/^#+\s*/, '')
        .trim(),
    )
    .filter((line) => line !== '')
    .slice(0, HOWTO_LINES)
  if (lines.length === 0) return ''
  if (lines.length === 1 && lines[0].toUpperCase() === 'UNKNOWN') return ''
  return lines.join('\n')
}
```

## Out of scope
Asking Gemini (the app does that with `askGemini`), and the button on the form.
