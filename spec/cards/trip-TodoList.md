# trip TodoList.tsx

**File:** `src/trip/TodoList.tsx`
**Tests:** `tests/trip-TodoList.test.tsx`
**Depends on:** `src/trip/types.ts`

## Purpose
A trip's to-do list: things to sort out before going, such as ordering currency or renewing a passport.

## Interface
```ts
import type { JSX } from 'react'
import type { Todo } from './types.ts'

export interface TodoListProps {
  /** Already in order, not-done first. */
  todos: Todo[]
  /** True when the to-do was added. */
  onAdd: (title: string) => boolean
  onToggle: (id: string) => void
  onDelete: (id: string) => void
}

export function TodoList(props: TodoListProps): JSX.Element
```

## Rules
- **section**: a `<section className="todos" aria-labelledby="todo-title">` starting with `<h2 id="todo-title">` reading `To do`.
- **add**: then a `<form className="add-todo">` holding a `<div className="field grow">` with a visible `<label htmlFor="new-todo">` reading `New to-do` and `<input id="new-todo" type="text" autoComplete="off">`, then `<button type="submit">` reading `Add`. Submitting calls `preventDefault()` and `onAdd(text)`; the box is emptied only when that returns true.
- **empty**: with no to-dos, a `<p className="empty">` reading `Nothing to do yet. Add things like ordering currency or renewing a passport.`
- **items**: otherwise a `<ul className="todo-items">` with one `<li>` per to-do, in the order given, holding `<input type="checkbox" id={'todo-' + todo.id}>` checked when `done`, whose change calls `onToggle(todo.id)`; a `<label htmlFor={'todo-' + todo.id}>` with the title, with `className="done"` when done and no `className` otherwise; and a `type="button"` button with `className="secondary"`, `aria-label={'Delete ' + todo.title}`, reading `Delete`, that calls `onDelete(todo.id)`.

## Out of scope
Changing a to-do's title.
