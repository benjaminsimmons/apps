import type { JSX } from 'react'

export interface FilterNoteProps {
  /** How many tasks the filters let through. */
  shown: number
  /** How many tasks there are before filtering. */
  total: number
  onClear: () => void
}

export function FilterNote(props: FilterNoteProps): JSX.Element {
  const { shown, total, onClear } = props
  const taskText = total === 1 ? 'task.' : 'tasks.'
  return (
    <p className="filter-note">
      {'Showing ' + shown + ' of ' + total + ' ' + taskText}{' '}
      <button type="button" className="secondary" onClick={() => onClear()}>Clear filters</button>
    </p>
  )
}
