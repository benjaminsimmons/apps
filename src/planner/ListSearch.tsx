import type { JSX } from 'react'

export interface ListSearchProps {
  /** The words in the box; '' when it is empty. */
  words: string
  /** Called with the box's whole new text. */
  onWords: (words: string) => void
  /** Opens Advanced search from this list; its button shows only when this is given. */
  onAdvanced?: () => void
}

/** The Search this list box, with the button that opens Advanced search beside it. */
export function ListSearch({ words, onWords, onAdvanced }: ListSearchProps): JSX.Element {
  return (
    <>
      <div className="field">
        <label htmlFor="filter-words">Search this list</label>
        <input id="filter-words" type="search" autoComplete="off" value={words} onChange={(e) => onWords(e.target.value)} />
      </div>
      {onAdvanced !== undefined && <button type="button" className="secondary" onClick={onAdvanced}>Advanced search on this list</button>}
    </>
  )
}
