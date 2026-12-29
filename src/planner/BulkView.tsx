import { useState } from 'react'
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import type { BulkAction } from './bulk.ts'
import { bulkPrompt, parseBulk, describeBulk } from './bulk.ts'

export interface BulkViewProps {
  data: PlannerData
  today: DateString
  hasGeminiKey: boolean
  /** Sends a prompt to Gemini and gives back its answer; it throws an Error whose message is shown. */
  ask: (prompt: string) => Promise<string>
  /** Makes the ticked changes as one change; false when it could not (the page shows why). */
  onApply: (actions: BulkAction[]) => boolean
  /** Undoes the last bulk change; false when it could not. */
  onUndo: () => boolean
  /** True while the last bulk change can still be undone. */
  canUndo: boolean
}

export function BulkView(props: BulkViewProps): JSX.Element {
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [changes, setChanges] = useState<BulkAction[]>([])
  const [ticked, setTicked] = useState<boolean[]>([])

  const send = async (event: React.FormEvent) => {
    event.preventDefault()
    if (text.trim() === '') return
    setBusy(true)
    setError('')
    setStatus('')
    try {
      const found = parseBulk(await props.ask(bulkPrompt(text, props.data, props.today)), props.data)
      setChanges(found)
      setTicked(found.map((change) => change.kind === 'deleteTask' || change.kind === 'deleteList' ? false : true))
      if (found.length === 0) setStatus('Gemini found nothing to change.')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const handleApply = () => {
    const selected = changes.filter((_, i) => ticked[i])
    if (selected.length === 0) return
    if (props.onApply(selected)) {
      setChanges([])
      setTicked([])
      setText('')
      const proposed = selected.filter((c) => c.kind === 'propose').length
      const made = selected.length - proposed
      setStatus([
        made > 0 ? `Made ${made} change${made === 1 ? '' : 's'}.` : '',
        proposed > 0 ? `Proposed ${proposed} change${proposed === 1 ? ', which waits' : 's, which wait'} in Settings under Proposed changes until you press Accept.` : '',
      ].filter((t) => t !== '').join(' '))
    }
  }

  const handleCancel = () => {
    setChanges([])
    setTicked([])
    setError('')
    setStatus('')
  }

  const handleUndo = () => {
    if (props.onUndo()) {
      setStatus('Changes undone.')
    }
  }

  const toggleTick = (index: number) => {
    const newTicked = [...ticked]
    newTicked[index] = !newTicked[index]
    setTicked(newTicked)
  }

  if (!props.hasGeminiKey) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Change in bulk</h1>
        <p>Add a Gemini key in <a href="#/planner/settings">Settings</a> to use this.</p>
      </section>
    )
  }

  const hasChanges = changes.length > 0
  const anyUnticked = changes.some((_, i) => !ticked[i])
  const anyTicked = changes.some((_, i) => ticked[i])

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Change in bulk</h1>
      <p>Ask for a change across your lists in plain words, such as "merge the Old list into Home" or "delete every done task older than a month". Gemini suggests the changes, and nothing changes until you approve them. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it.</p>
      
      <form className="bulk-ask" onSubmit={send}>
        <label htmlFor="bulk-request">What should change?</label>
        <textarea id="bulk-request" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy}>{busy ? 'Asking Gemini…' : 'Ask Gemini'}</button>
      </form>
      <p className="hint">Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, and your settings, task layouts and saved searches. Attachment folders are not sent.</p>

      {error && <p role="alert">{error}</p>}
      
      {status && <p role="status">{status}</p>}

      {hasChanges && (
        <>
          <h2>Gemini suggests</h2>
          {anyUnticked && <p className="hint">Deletions start unticked: tick one to include it.</p>}
          <ul className="bulk-actions">
            {changes.map((change, index) => (
              <li key={index}>
                <input 
                  type="checkbox" 
                  id={'bulk-' + index} 
                  checked={ticked[index]} 
                  onChange={() => toggleTick(index)} 
                />
                <label htmlFor={'bulk-' + index}>{describeBulk(change, props.data)}</label>
              </li>
            ))}
          </ul>
          <div className="bulk-buttons">
            <button type="button" onClick={handleApply} disabled={!anyTicked}>Make these changes</button>
            <button type="button" className="secondary" onClick={handleCancel}>Cancel</button>
          </div>
        </>
      )}

      {props.canUndo && status && !status.includes('Changes undone.') && (
        <button type="button" className="secondary" onClick={handleUndo}>Undo</button>
      )}
    </section>
  )
}
