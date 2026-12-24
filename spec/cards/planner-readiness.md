# planner readiness.ts

**File:** `src/planner/readiness.ts`
**Tests:** `tests/planner-readiness.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/suggest.ts`, `src/shared/gemini.ts`

## Purpose
"Planner: a readiness check with Gemini before Start work, in place of the spec card draft": writes the question that asks
Gemini whether a development task says what to do, why, and when it is done, reads Gemini's verdict (ready, or its open
questions), and writes the questions for the task's notes, where the person answers them.

## Interface
```ts
import type { PlannerData, Task } from './types.ts'
import { GEMINI_MODEL } from '../shared/gemini.ts'

/** Gemini's verdict on a task: ready, or the questions still open. */
export type Readiness = { ready: true } | { ready: false; questions: string[] }

/** The model the check asks: GEMINI_MODEL until a trial on real tasks chooses another. */
export const READINESS_MODEL: string = GEMINI_MODEL

/** The heading the questions go under, at the end of the task's notes. */
export const QUESTIONS_HEADING = '## Open questions from Gemini'

export function readinessPrompt(task: Task, data: PlannerData, sent: string[], skipped: string[]): string
export function parseReadiness(answer: string): Readiness | null
export function questionsNotes(questions: string[]): string
```

## Rules
- **prompt**: these four lines, then the task's details (the lines `stepsPrompt(task, data, false)` gives after its first two), joined with `\n`:
  1. `Check this development task before a developer starts on it. The developer has the code, but knows only what this task, its notes and its attached files say.`
  2. `It is ready when it says what to do, why, and how to tell it is done. List each open question only the task's owner can answer; leave out anything the code can settle.`
  3. `The notes may hold open questions from an earlier check, under "## Open questions from Gemini", with the owner's answers; do not ask an answered one again.` (built from `QUESTIONS_HEADING`)
  4. `Reply with READY alone when nothing is open. Otherwise reply with one question per line, each starting "- ", and nothing else.`
- **files**: after the details, when `sent` is not empty, the line `Attached files, sent with this message: ` and the names joined with `, `; then, when `skipped` is not empty, `Attached but not sent (a type Gemini cannot read, or too big): ` and those names joined with `, `. Neither line when its list is empty.
- **parse-questions**: the answer's lines, each trimmed, leaving out blank lines and lines starting with three backticks. A line matching `/^(?:[-*•]|\d+[.)])\s+(.*)$/` is a question: the text after the marker with every `**` removed, trimmed, and dropped when blank. At most the first 10, each over 300 characters cut to its first 299 and `…`. When there are any, the answer is `{ ready: false, questions }`, even if a line says READY. Example: `'Two things:\n- Which page?\n2. Why now?\n* **Who** uses it?'` gives `{ ready: false, questions: ['Which page?', 'Why now?', 'Who uses it?'] }`.
- **parse-ready**: with no questions, when the first of those lines, with every `*`, `#`, `.`, `!`, `:` and space removed and upper-cased, is `READY`, the answer is `{ ready: true }`. Examples: `'READY'`, `'**Ready.**'`, `'```\nREADY\n```'`.
- **parse-none**: anything else is null. Examples: `'I cannot tell.'`, `''`, `'Ready, but check the colours.'`.
- **notes**: `questionsNotes(['Which page?', 'Why now?'])` is `'## Open questions from Gemini\n\n- Which page?\n- Why now?'`.
- **model**: `READINESS_MODEL` is `GEMINI_MODEL`.

## Shape
```ts
const lines = answer.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('```'))
const questions: string[] = []
for (const line of lines) {
  const found = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
  const text = found === null ? '' : found[1].replaceAll('**', '').trim()
  if (text !== '' && questions.length < 10) questions.push(text.length > 300 ? text.slice(0, 299) + '…' : text)
}
```

## Out of scope
Reading the attached files (`checkReadiness.ts`), the button and its result (`ReadinessCheck.tsx`), a chat with Gemini.

## Exact code
Tested in a scratch copy; the runner applies it.

````
import type { PlannerData, Task } from './types.ts'
import { stepsPrompt } from './suggest.ts'
import { GEMINI_MODEL } from '../shared/gemini.ts'

/** Gemini's verdict on a task: ready, or the questions still open. */
export type Readiness = { ready: true } | { ready: false; questions: string[] }

/** The model the check asks: GEMINI_MODEL until a trial on real tasks chooses another. */
export const READINESS_MODEL: string = GEMINI_MODEL

/** The heading the questions go under, at the end of the task's notes. */
export const QUESTIONS_HEADING = '## Open questions from Gemini'

/** The question asking Gemini whether a development task says what to do, why, and when it is done. */
export function readinessPrompt(task: Task, data: PlannerData, sent: string[], skipped: string[]): string {
  const lines = [
    'Check this development task before a developer starts on it. The developer has the code, but knows only what this task, its notes and its attached files say.',
    'It is ready when it says what to do, why, and how to tell it is done. List each open question only the task\'s owner can answer; leave out anything the code can settle.',
    'The notes may hold open questions from an earlier check, under "' + QUESTIONS_HEADING + '", with the owner\'s answers; do not ask an answered one again.',
    'Reply with READY alone when nothing is open. Otherwise reply with one question per line, each starting "- ", and nothing else.',
    ...stepsPrompt(task, data, false).split('\n').slice(2),
  ]
  if (sent.length > 0) lines.push('Attached files, sent with this message: ' + sent.join(', '))
  if (skipped.length > 0) lines.push('Attached but not sent (a type Gemini cannot read, or too big): ' + skipped.join(', '))
  return lines.join('\n')
}

/** Gemini's verdict from its answer: its questions, READY, or null when it cannot be read. */
export function parseReadiness(answer: string): Readiness | null {
  const lines = answer.split('\n').map((l) => l.trim()).filter((l) => l !== '' && !l.startsWith('```'))
  const questions: string[] = []
  for (const line of lines) {
    const found = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line)
    const text = found === null ? '' : found[1].replaceAll('**', '').trim()
    if (text !== '' && questions.length < 10) questions.push(text.length > 300 ? text.slice(0, 299) + '…' : text)
  }
  if (questions.length > 0) return { ready: false, questions }
  if (lines.length > 0 && lines[0].replace(/[*#.!: ]/g, '').toUpperCase() === 'READY') return { ready: true }
  return null
}

/** The questions as they go at the end of the notes, under their heading. */
export function questionsNotes(questions: string[]): string {
  return QUESTIONS_HEADING + '\n\n' + questions.map((q) => '- ' + q).join('\n')
}
````
