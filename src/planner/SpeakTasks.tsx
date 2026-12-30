import { useEffect, useState, type JSX } from 'react'
import { todayString } from '../shared/dates.ts'
import { LISTEN_FAILED, type Listener } from '../shared/speech.ts'
import { addWords, type AddNew } from './addWords.ts'
import { readTask, whenText } from './readTask.ts'
import { spokenTasks } from './spokenTasks.ts'

/** One task heard; `asTyped` keeps a day in its words as part of its name. */
interface Heard { text: string, asTyped: boolean }

/** Listens for one or more tasks, and shows them to check before any is added. */
export function SpeakTasks({ listener, onAdd }: { listener: Listener, onAdd: AddNew }): JSX.Element {
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState<Heard[]>([])
  const [problem, setProblem] = useState('')
  const now = new Date()
  // Leaving the page turns the microphone off.
  useEffect(() => () => listener.stop(), [listener])

  const listen = () => {
    if (listening) { listener.stop(); return }
    setProblem('')
    setListening(true)
    try {
      listener.start(
        (text) => setHeard((before) => [...before, ...spokenTasks(text).map((t) => ({ text: t, asTyped: false }))]),
        setProblem, () => setListening(false),
      )
    } catch {
      setListening(false)
      setProblem(LISTEN_FAILED)
    }
  }
  const change = (i: number, changes: Partial<Heard>) => setHeard(heard.map((t, j) => (j === i ? { ...t, ...changes } : t)))
  const kept = heard.filter((t) => t.text.trim() !== '')
  const add = () => {
    const left = kept.filter((t) => !addWords(onAdd, t.text, 'none', t.asTyped, new Date()))
    setHeard(left)
    setProblem(left.length > 0 ? 'Not added yet. A task name can have up to 200 characters.' : '')
  }

  return (
    <div className="speak-tasks">
      <button type="button" className={listening ? undefined : 'secondary'} aria-pressed={listening} onClick={listen}>{listening ? 'Stop listening' : heard.length > 0 ? 'Speak more tasks' : 'Speak tasks'}</button>
      {listening && <p role="status">Listening. Say "next task" between tasks.</p>}
      {problem !== '' && <p role="alert">{problem}</p>}
      {heard.length > 0 && (
        <>
          <ul aria-label="Tasks heard">
            {heard.map(({ text, asTyped }, i) => {
              const read = asTyped ? null : readTask(text, now)
              return (
                <li key={i}>
                  <input type="text" aria-label={`Task ${i + 1} heard`} value={text} onChange={(e) => change(i, { text: e.target.value })} />
                  <button type="button" className="secondary" aria-label={`Leave out task ${i + 1}`} onClick={() => setHeard(heard.filter((_, j) => j !== i))}>Leave out</button>
                  {read !== null && <p>{whenText(read, todayString(now))} <button type="button" className="secondary" aria-label={`Keep the words of task ${i + 1}`} onClick={() => change(i, { asTyped: true })}>Keep the words</button></p>}
                </li>
              )
            })}
          </ul>
          <button type="button" disabled={kept.length === 0} onClick={add}>{kept.length === 1 ? 'Add this task' : `Add these ${kept.length} tasks`}</button>
        </>
      )}
    </div>
  )
}
