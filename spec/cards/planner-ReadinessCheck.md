# planner ReadinessCheck.tsx

**File:** `src/planner/ReadinessCheck.tsx`
**Tests:** `tests/planner-ReadinessCheck.test.tsx`
**Depends on:** `src/planner/readiness.ts`, `src/planner/suggestNotes.ts`

## Purpose
In a development task's details, the "Check this task is ready with Gemini" button and Gemini's verdict: ready, or its open
questions, which can be added to the notes for the person to answer before checking again
("Planner: a readiness check with Gemini before Start work, in place of the spec card draft").

## Interface
```ts
import type { JSX } from 'react'
import type { Readiness } from './readiness.ts'

export interface ReadinessCheckProps {
  /** Runs the check: reads the task's files, asks Gemini, and gives its verdict; null when the answer could not be read. */
  onCheck: () => Promise<Readiness | null>
  /** Adds the questions to the end of the task's notes; true when it did. */
  onAddQuestions: (questions: string[]) => boolean
}

export function ReadinessCheck(props: ReadinessCheckProps): JSX.Element
```

## Rules
- **ask**: a `<section className="readiness-check" aria-label="Readiness check">` holding a `secondary` button calling `onCheck`, reading `Check this task is ready with Gemini` until a check has answered and `Check again with Gemini` after; while a check runs it reads `Gemini is checking…`, is disabled, and the status reads `Reading the task's files, then asking Gemini…`.
- **hint**: under the button, `<p className="hint">` `Google is sent the task's title, list, notes, "Done when", due date, priority, Focus plan, size and steps, with the images and files attached to it that Gemini can read: pictures, PDFs and text files. Answer its questions in the notes and check again; press Start work once it finds none.`
- **status**: a `<p role="status">` is always last in the section. `{ ready: true }` sets it to `Gemini finds this task ready: it says what to do, why, and when it is done.`; null to `NOTES_UNREAD` (from `./suggestNotes.ts`); a failure to the error's message (`e instanceof Error ? e.message : String(e)`); questions to `''`.
- **questions**: with questions, between the hint and the status: `<h3>` `Open questions`, an `<ol>` with one `<li>` per question, `<p className="hint">` `Answer them in the notes, then check again.`, and a button `Add the questions to the notes`. A ready answer, an unreadable one or a failure shows no questions; each new check drops the last one's questions.
- **add**: `Add the questions to the notes` calls `onAddQuestions(questions)`. On true the button goes and the status reads `The questions are at the end of the notes.`; on false it stays and the status reads `Planner could not add the questions to the notes.`

## Shape
```tsx
<section className="readiness-check" aria-label="Readiness check">
  <button type="button" className="secondary" disabled={busy} onClick={() => { void check() }}>{label}</button>
  <p className="hint">…</p>
  {questions.length > 0 && <>
    <h3>Open questions</h3>
    <ol>{questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
    <p className="hint">Answer them in the notes, then check again.</p>
    {!added && <button type="button" onClick={add}>Add the questions to the notes</button>}
  </>}
  <p role="status">{message}</p>
</section>
```

## Out of scope
Reading files or asking Gemini (the `onCheck` the panel gives), Start work itself, a chat with Gemini.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { Readiness } from './readiness.ts'
import { NOTES_UNREAD } from './suggestNotes.ts'

export interface ReadinessCheckProps {
  /** Runs the check: reads the task's files, asks Gemini, and gives its verdict; null when the answer could not be read. */
  onCheck: () => Promise<Readiness | null>
  /** Adds the questions to the end of the task's notes; true when it did. */
  onAddQuestions: (questions: string[]) => boolean
}

/** The "Check this task is ready with Gemini" button and Gemini's verdict: ready, or its open questions for the notes. */
export function ReadinessCheck(props: ReadinessCheckProps): JSX.Element {
  const [busy, setBusy] = useState(false)
  const [checked, setChecked] = useState(false)
  const [questions, setQuestions] = useState<string[]>([])
  const [added, setAdded] = useState(false)
  const [message, setMessage] = useState('')
  const check = async () => {
    setBusy(true)
    setQuestions([])
    setAdded(false)
    setMessage('Reading the task\'s files, then asking Gemini…')
    try {
      const verdict = await props.onCheck()
      if (verdict === null) setMessage(NOTES_UNREAD)
      else if (verdict.ready) setMessage('Gemini finds this task ready: it says what to do, why, and when it is done.')
      else { setQuestions(verdict.questions); setMessage('') }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
      setChecked(true)
    }
  }
  const add = () => {
    if (props.onAddQuestions(questions)) {
      setAdded(true)
      setMessage('The questions are at the end of the notes.')
    } else {
      setMessage('Planner could not add the questions to the notes.')
    }
  }
  const label = busy ? 'Gemini is checking…' : checked ? 'Check again with Gemini' : 'Check this task is ready with Gemini'
  return (
    <section className="readiness-check" aria-label="Readiness check">
      <button type="button" className="secondary" disabled={busy} onClick={() => { void check() }}>{label}</button>
      <p className="hint">Google is sent the task&apos;s title, list, notes, &quot;Done when&quot;, due date, priority, Focus plan, size and steps, with the images and files attached to it that Gemini can read: pictures, PDFs and text files. Answer its questions in the notes and check again; press Start work once it finds none.</p>
      {questions.length > 0 && <>
        <h3>Open questions</h3>
        <ol>{questions.map((q, i) => <li key={i}>{q}</li>)}</ol>
        <p className="hint">Answer them in the notes, then check again.</p>
        {!added && <button type="button" onClick={add}>Add the questions to the notes</button>}
      </>}
      <p role="status">{message}</p>
    </section>
  )
}
```
