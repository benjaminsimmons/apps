import { useState, type JSX } from 'react'
import { todayString } from '../shared/dates.ts'
import type { Listener } from '../shared/speech.ts'
import { addWords, type AddNew } from './addWords.ts'
import { readTask, whenText } from './readTask.ts'
import { spokenTasks } from './spokenTasks.ts'

/** Listens for one or more tasks, and shows them to check before any is added. */
export function SpeakTasks({ listener, onAdd }: { listener: Listener, onAdd: AddNew }): JSX.Element {
  const [listening, setListening] = useState(false)
  const [heard, setHeard] = useState<string[]>([])
  const [problem, setProblem] = useState('')
  const now = new Date()

  const listen = () => {
    if (listening) { listener.stop(); return }
    setProblem('')
    setListening(true)
    listener.start((text) => setHeard((before) => [...before, ...spokenTasks(text)]), setProblem, () => setListening(false))
  }
  const add = () => {
    const kept = heard.filter((t) => t.trim() !== '')
    setHeard(kept.filter((t) => !addWords(onAdd, t, 'none', false, new Date())))
  }
  const count = heard.filter((t) => t.trim() !== '').length

  return (
    <div className="speak-tasks">
      <button type="button" className="secondary" aria-pressed={listening} onClick={listen}>{listening ? 'Stop listening' : heard.length > 0 ? 'Speak more tasks' : 'Speak tasks'}</button>
      {listening && <p role="status">Listening. Say "next task" between tasks.</p>}
      {problem !== '' && <p role="alert">{problem}</p>}
      {heard.length > 0 && (
        <>
          <ul aria-label="Tasks heard">
            {heard.map((text, i) => {
              const read = readTask(text, now)
              return (
                <li key={i}>
                  <input type="text" aria-label={`Task ${i + 1} heard`} value={text} onChange={(e) => setHeard(heard.map((t, j) => (j === i ? e.target.value : t)))} />
                  <button type="button" className="secondary" aria-label={`Leave out task ${i + 1}`} onClick={() => setHeard(heard.filter((_, j) => j !== i))}>Leave out</button>
                  {read !== null && <p>{whenText(read, todayString(now))}</p>}
                </li>
              )
            })}
          </ul>
          <button type="button" disabled={count === 0} onClick={add}>{count === 1 ? 'Add this task' : `Add these ${count} tasks`}</button>
        </>
      )}
    </div>
  )
}
