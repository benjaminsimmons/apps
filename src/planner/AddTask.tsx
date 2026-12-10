import { useState } from 'react'
import type { JSX, FormEvent } from 'react'

export function AddTask(props: { onAdd: (title: string) => boolean }): JSX.Element {
  const [inputValue, setInputValue] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const success = props.onAdd(inputValue)
    if (success) {
      setInputValue('')
    }
  }

  return (
    <form className="add-task" onSubmit={handleSubmit}>
      <label htmlFor="add-task">Add a task</label>
      <input
        id="add-task"
        type="text"
        autoComplete="off"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
      />
      <button type="submit">Add</button>
    </form>
  )
}
