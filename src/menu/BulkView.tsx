import { useState, type FormEvent, type JSX } from 'react'
import type { MenuData } from './types.ts'
import { bulkPrompt, describeBulk, parseBulk, startsTicked, type MenuBulkAction } from './bulk.ts'

export interface BulkViewProps {
  data: MenuData
  hasGeminiKey: boolean
  /** Sends a prompt to Gemini and gives back its answer; it throws an Error whose message is shown. */
  ask: (prompt: string) => Promise<string>
  /** Makes the ticked changes as one change; false when it could not (the page shows why). */
  onApply: (actions: MenuBulkAction[]) => boolean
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
  const [changes, setChanges] = useState<MenuBulkAction[]>([])
  const [ticked, setTicked] = useState<boolean[]>([])
  const [made, setMade] = useState(false)

  const send = async (event: FormEvent) => {
    event.preventDefault()
    if (text.trim() === '') return
    setBusy(true)
    setError('')
    setStatus('')
    setMade(false)
    try {
      const found = parseBulk(await props.ask(bulkPrompt(text, props.data)), props.data)
      setChanges(found)
      setTicked(found.map(startsTicked))
      if (found.length === 0) setStatus('Gemini found nothing to change.')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
    setBusy(false)
  }

  const apply = () => {
    const selected = changes.filter((_, i) => ticked[i])
    if (selected.length === 0) return
    if (props.onApply(selected)) {
      setChanges([])
      setTicked([])
      setText('')
      setMade(true)
      setStatus('Made ' + selected.length + (selected.length === 1 ? ' change.' : ' changes.'))
    }
  }

  const cancel = () => {
    setChanges([])
    setTicked([])
    setError('')
    setStatus('')
  }

  const undo = () => {
    if (props.onUndo()) {
      setMade(false)
      setStatus('Changes undone.')
    }
  }

  const toggle = (index: number) => setTicked(ticked.map((t, i) => (i === index ? !t : t)))

  if (!props.hasGeminiKey) {
    return (
      <section aria-labelledby="view-title">
        <h1 id="view-title">Change meals in bulk</h1>
        <p>Add a Gemini key in <a href="#/menu/settings">Settings</a> to use this.</p>
      </section>
    )
  }

  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Change meals in bulk</h1>
      <p>Ask for a change across your meals in plain words, such as "make every meal dairy free" or "add garlic bread to the pasta meals". Gemini suggests the changes, and nothing changes until you approve them.</p>
      <form className="bulk-ask" onSubmit={send}>
        <label htmlFor="bulk-request">What should change?</label>
        <textarea id="bulk-request" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={busy}>{busy ? 'Asking Gemini…' : 'Ask Gemini'}</button>
      </form>
      <p className="hint">Google is sent your request, your food preferences, this week's meals, and every meal with its ingredients, recipe, tags, seasons, which meals of the day it suits, how many it serves and how long it takes.</p>
      {error !== '' && <p role="alert">{error}</p>}
      {status !== '' && <p role="status">{status}</p>}
      {changes.length > 0 && (
        <>
          <h2>Gemini suggests</h2>
          {ticked.some((t) => !t) && <p className="hint">Deletions start unticked: tick one to include it.</p>}
          <ul className="bulk-actions">
            {changes.map((change, index) => (
              <li key={index}>
                <input type="checkbox" id={'bulk-' + index} checked={ticked[index]} onChange={() => toggle(index)} />
                <label htmlFor={'bulk-' + index}>{describeBulk(change, props.data)}</label>
              </li>
            ))}
          </ul>
          <div className="bulk-buttons">
            <button type="button" onClick={apply} disabled={!ticked.some((t) => t)}>Make these changes</button>
            <button type="button" className="secondary" onClick={cancel}>Cancel</button>
          </div>
        </>
      )}
      {props.canUndo && made && <button type="button" className="secondary" onClick={undo}>Undo</button>}
    </section>
  )
}
