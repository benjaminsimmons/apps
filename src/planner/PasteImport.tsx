import { useState } from 'react'
import type { JSX } from 'react'
import type { PasteRow } from './paste.ts'
import { parsePaste } from './paste.ts'

export function PasteImport(props: { defaultList: string; onImport: (rows: PasteRow[]) => boolean }): JSX.Element {
  const [text, setText] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  const preview = parsePaste(text, props.defaultList)
  const n = preview.rows.length
  const hasProblems = preview.problems.length > 0
  const hasSteps = preview.rows.some((row) => row.steps.length > 0)

  const handleImport = () => {
    if (preview.rows.length === 0) return
    
    const success = props.onImport(preview.rows)
    if (success) {
      setText('')
      setStatus(`Imported ${preview.rows.length} task${preview.rows.length === 1 ? '' : 's'}.`)
    }
  }

  return (
    <section aria-labelledby="paste-title">
      <h2 id="paste-title">Paste to import</h2>
      <p>Paste one task per line, or rows copied from a spreadsheet with a header row: Title, List, Due, Notes, Important, Done, Steps.</p>
      <p>Put a task's steps in its Steps cell, separated by semicolons. Start a step with [x] to mark it done.</p>
      
      <label htmlFor="paste-box">Tasks to import</label>
      <textarea 
        id="paste-box" 
        rows={8} 
        value={text} 
        onChange={(e) => setText(e.target.value)} 
      />
      
      {n > 0 && (
        <>
          <table>
            <caption>Preview: {n} task{ n === 1 ? '' : 's' }</caption>
            <thead>
              <tr>
                <th scope="col">Title</th>
                <th scope="col">List</th>
                <th scope="col">Due</th>
                <th scope="col">Done</th>
                {hasSteps && <th scope="col">Steps</th>}
              </tr>
            </thead>
            <tbody>
              {preview.rows.map((row, i) => (
                <tr key={i}>
                  <td>{row.title}</td>
                  <td>{row.list}</td>
                  <td>{row.due || ''}</td>
                  <td>{row.done ? 'Yes' : 'No'}</td>
                  {hasSteps && <td>{row.steps.length}</td>}
                </tr>
              ))}
            </tbody>
          </table>
          
          {hasProblems && (
            <ul className="problems">
              {preview.problems.map((problem, i) => (
                <li key={i}>{problem}</li>
              ))}
            </ul>
          )}
        </>
      )}
      
      <button 
        type="button" 
        onClick={handleImport} 
        disabled={n === 0}
      >
        Import {n} task{ n === 1 ? '' : 's' }
      </button>
      
      {status && <p role="status">{status}</p>}
    </section>
  )
}
