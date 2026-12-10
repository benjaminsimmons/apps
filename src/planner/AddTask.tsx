import { useState } from 'react'
import type { JSX } from 'react'
import type { Repeat } from './types.ts'

export function AddTask(props: { onAdd: (title: string, repeat: Repeat) => boolean }): JSX.Element {
  const [title, setTitle] = useState('')
  const [repeat, setRepeat] = useState<Repeat>('none')

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    const success = props.onAdd(title, repeat)
    if (success) {
      setTitle('')
      setRepeat('none')
    }
  }

  return (
    <form className="add-task" onSubmit={submit}>
      <div className="field grow">
        <label htmlFor="add-task">Add a task</label>
        <input
          id="add-task"
          type="text"
          autoComplete="off"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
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
  )
}
