import { ShareMark } from '../shared/ShareContext.tsx'
import type { FormEvent, JSX } from 'react'
import type { Todo } from './types.ts'

export interface TodoListProps {
  /** Already in order, not-done first. */
  todos: Todo[]
  /** True when the to-do was added. */
  onAdd: (title: string) => boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function TodoList(props: TodoListProps): JSX.Element {
  const { todos, onAdd, onToggle, onDelete } = props

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const input = form.elements.namedItem('new-todo') as HTMLInputElement
    const title = input.value.trim()
    if (title && onAdd(title)) {
      input.value = ''
    }
  }

  return (
    <section className="todos" aria-labelledby="todo-title">
      <h2 id="todo-title" tabIndex={-1}>To do</h2>
      <form className="add-todo" onSubmit={handleSubmit}>
        <div className="field grow">
          <label htmlFor="new-todo">New to-do</label>
          <input id="new-todo" type="text" autoComplete="off" name="new-todo" />
        </div>
        <button type="submit">Add</button>
      </form>
      {todos.length === 0 ? (
        <p className="empty">Nothing to do yet. Add things like ordering currency or renewing a passport.</p>
      ) : (
        <ul className="todo-items">
          {todos.map(todo => (
            <li key={todo.id}>
              <input
                type="checkbox"
                id={'todo-' + todo.id}
                checked={todo.done}
                onChange={() => onToggle(todo.id)}
              />
              <label htmlFor={'todo-' + todo.id} className={todo.done ? 'done' : ''}>
                {todo.title}<ShareMark id={todo.id} />
              </label>
              <button
                type="button"
                className="secondary"
                aria-label={'Delete ' + todo.title}
                onClick={() => onDelete(todo.id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
