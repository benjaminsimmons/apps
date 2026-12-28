import type { JSX } from 'react'
import type { Exercise } from './types.ts'
import { linksOf, linkText } from './links.ts'

/** A button for each of the exercise's links, opening it in a new tab; nothing when it has none. */
export function ExerciseLinks({ exercise }: { exercise: Exercise }): JSX.Element | null {
  const links = linksOf(exercise)
  if (links.length === 0) return null
  return (
    <div className="exercise-links">
      {links.map((l, i) => (
        <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" aria-label={linkText(l) + ', for ' + exercise.name + ' (opens in a new tab)'}>{linkText(l)}</a>
      ))}
    </div>
  )
}
