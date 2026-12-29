import { useState } from 'react'
import type { JSX } from 'react'
import type { Repeat } from './types.ts'
import { todayString } from '../shared/dates.ts'
import { browserListener, type Listener } from '../shared/speech.ts'
import { addWords, type AddNew } from './addWords.ts'
import { readTask, whenText } from './readTask.ts'
import { SpeakTasks } from './SpeakTasks.tsx'
import { TitleBox } from './TitleBox.tsx'

export function AddTask({ onAdd, listener: given }: { onAdd: AddNew, listener?: Listener | null }): JSX.Element {
  // Kept for as long as the box is on the page, so "Stop listening" stops the listener that started.
  const [listener] = useState(() => given === undefined ? browserListener(window) : given)
  const [title, setTitle] = useState('')
  const [repeat, setRepeat] = useState<Repeat>('none')
  const [asTyped, setAsTyped] = useState(false)
  const now = new Date()
  const read = asTyped ? null : readTask(title, now)

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    if (addWords(onAdd, title, repeat, asTyped, new Date())) {
      setTitle('')
      setRepeat('none')
      setAsTyped(false)
    }
  }
  const change = (value: string) => {
    setTitle(value)
    if (value === '') setAsTyped(false)
  }

  return (
    <>
      <form className="add-task" onSubmit={submit}>
        <div className="field grow">
          <label htmlFor="add-task">Add a task</label>
          <TitleBox id="add-task" value={title} onChange={change} />
        </div>
        <div className="field">
          <label htmlFor="add-repeat">Repeat</label>
          <select
            id="add-repeat"
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as Repeat)}
          >
            <option value="none">Never</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
            <option value="yearly">Yearly</option>
          </select>
        </div>
        <button type="submit">Add</button>
      </form>
      {read !== null && (
        <div className="add-read">
          <p role="status">{whenText(repeat === 'none' ? read : { ...read, repeat }, todayString(now))}</p>
          <button type="button" className="secondary" onClick={() => { setAsTyped(true); document.getElementById('add-task')?.focus() }}>Keep the words as typed</button>
        </div>
      )}
      {listener !== null && <SpeakTasks listener={listener} onAdd={onAdd} />}
    </>
  )
}
