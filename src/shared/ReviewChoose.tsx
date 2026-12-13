import { useState } from 'react'
import type { JSX } from 'react'
import type { ReviewKind } from './review.ts'

export interface ReviewChooseRow {
  id: string
  kind: ReviewKind
  /** The item's name, such as a meal's name. */
  title: string
  /** The item in full, one line each, such as each ingredient and the recipe's lines. */
  lines: string[]
}

export interface ReviewChooseProps {
  /** Where it came from, such as `3 meals from Ketan.json` or `Gemini's answer`. */
  source: string
  rows: ReviewChooseRow[]
  /** Called with the ids to take in, in row order. */
  onImport: (ids: string[]) => void
  onCancel: () => void
}

export function ReviewChoose(props: ReviewChooseProps): JSX.Element {
  const { source, rows, onImport, onCancel } = props
  
  // Filter out 'same' kind rows for display
  const displayRows = rows.filter(row => row.kind !== 'same')
  
  // Count 'same' rows to show in the summary
  const sameCount = rows.filter(row => row.kind === 'same').length
  
  // Track which checkboxes are checked
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set(displayRows.map(r => r.id)))
  
  const handleCheckboxChange = (id: string) => {
    setCheckedIds(prev => {
      const newSet = new Set(prev)
      if (newSet.has(id)) {
        newSet.delete(id)
      } else {
        newSet.add(id)
      }
      return newSet
    })
  }
  
  const handleImportAll = () => {
    onImport(displayRows.map(r => r.id))
  }
  
  const handleImportTicked = () => {
    onImport([...checkedIds])
  }
  
  // If no rows to display, show "nothing new" message and only close button
  if (displayRows.length === 0) {
    return (
      <section aria-labelledby="review-title">
        <h2 id="review-title">Review before importing</h2>
        <p>From {source}. Tick what you want to keep. Nothing is saved until you import.</p>
        <p>Nothing new here: everything is the same as yours.</p>
        <button type="button" className="secondary" onClick={onCancel}>Close</button>
      </section>
    )
  }
  
  // Show summary of 'same' items
  const sameText = sameCount === 1 
    ? '1 item is the same as yours and is left out.'
    : `${sameCount} items are the same as yours and are left out.`
  
  return (
    <section aria-labelledby="review-title">
      <h2 id="review-title">Review before importing</h2>
      <p>From {source}. Tick what you want to keep. Nothing is saved until you import.</p>
      {sameCount > 0 && <p>{sameText}</p>}
      
      {displayRows.map(row => {
        const mark = row.kind === 'new' ? 'new' : 
                    row.kind === 'changed' ? 'changes yours' : 
                    'removes yours'
        
        return (
          <article key={row.id} className="review-row">
            <label>
              <input
                type="checkbox"
                checked={checkedIds.has(row.id)}
                onChange={() => handleCheckboxChange(row.id)}
              />
              {row.title} ({mark})
            </label>
            
            {row.lines.length > 0 && (
              <details>
                <summary>Show all</summary>
                <ul>
                  {row.lines.map((line, i) => (
                    <li key={i}>{line}</li>
                  ))}
                </ul>
              </details>
            )}
          </article>
        )
      })}
      
      <button type="button" onClick={handleImportAll}>Import all</button>
      <button 
        type="button" 
        onClick={handleImportTicked} 
        disabled={checkedIds.size === 0}
      >
        Import ticked
      </button>
      <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
    </section>
  )
}
