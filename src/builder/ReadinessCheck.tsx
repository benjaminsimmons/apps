import { useState, type JSX } from 'react'
import type { Readiness } from '../planner/readiness.ts'
import { NOTES_UNREAD } from '../planner/suggestNotes.ts'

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
      setMessage('App Builder could not add the questions to the notes.')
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
