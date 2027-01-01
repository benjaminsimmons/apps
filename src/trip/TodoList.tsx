import { ShareMark } from '../shared/ShareContext.tsx'
import type { FormEvent, JSX, ReactNode } from 'react'
import type { Todo } from './types.ts'

/** What a list of things to tick is called. */
export interface ListWords {
  /** Starts the ids of the list's heading and box. */
  id: string
  heading: string
  /** The label of the box for a new one. */
  add: string
  /** What the Add button is called to a screen reader, when "Add" alone would not say which list. */
  button?: string
  empty: string
}

const TO_DO: ListWords = {
  id: 'todo', heading: 'To do', add: 'New to-do',
  empty: 'Nothing to do yet. Add things like ordering currency or renewing a passport.',
}

export interface TodoListProps {
  /** Left out for the to-do list. */
  words?: ListWords
  /** Shown under the box for a new one. */
  children?: ReactNode
  /** Already in order, not-done first. */
  todos: Todo[]
  /** True when the to-do was added. */
  onAdd: (title: string) => boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function TodoList(props: TodoListProps): JSX.Element {
  const { words = TO_DO, todos, onAdd, onToggle, onDelete } = props

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const input = form.elements.namedItem('new-' + words.id) as HTMLInputElement
    const title = input.value.trim()
    if (title && onAdd(title)) {
      input.value = ''
    }
  }

  return (
    <section className="todos" aria-labelledby={words.id + '-title'}>
      <h2 id={words.id + '-title'} tabIndex={-1}>{words.heading}</h2>
      <form className="add-todo" onSubmit={handleSubmit}>
        <div className="field grow">
          <label htmlFor={'new-' + words.id}>{words.add}</label>
          <input id={'new-' + words.id} type="text" autoComplete="off" name={'new-' + words.id} />
        </div>
        <button type="submit" aria-label={words.button}>Add</button>
      </form>
      {props.children}
      {todos.length === 0 ? (
        <p className="empty">{words.empty}</p>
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
