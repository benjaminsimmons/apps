# menu BulkView.tsx

**File:** `src/menu/BulkView.tsx`
**Tests:** `tests/menu-BulkView.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/bulk.ts`

## Purpose
The "Change meals in bulk" page: type a request, see Gemini's suggested changes in plain words with tick boxes,
make the ticked ones as one change, and undo it ("Bulk edits with Gemini like the planner function. Free text plus
context of all menus ingredients meals and preferences plus apply changes and undo"). Built like Planner's
`src/planner/BulkView.tsx`.

## Interface
```ts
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

export function BulkView(props: BulkViewProps): JSX.Element
```

## Rules
- **no-key**: with no Gemini key, only `<h1 id="view-title">Change meals in bulk</h1>` and `<p>Add a Gemini key in Settings to use this.</p>`.
- **ask**: otherwise the heading, the purpose paragraph, `<form className="bulk-ask">` with the `What should change?` box (id `bulk-request`) and `Ask Gemini` (reading `Asking Gemini…` and disabled while it waits), and the `<p className="hint">` saying what Google is sent. An empty request sends nothing.
  Sending calls `ask(bulkPrompt(text, data))` and `parseBulk` on the answer; an error shows in `<p role="alert">`, and no changes show `Gemini found nothing to change.` in `<p role="status">`.
- **changes**: `<h2>Gemini suggests</h2>`, then, when any start unticked, the hint `Deletions start unticked: tick one to include it.`, then `<ul className="bulk-actions">` with one tick box per change (id `'bulk-' + index`, label `describeBulk(change, data)`, ticked as `startsTicked` says), then `Make these changes` (disabled with nothing ticked) and `Cancel`.
- **apply**: `Make these changes` calls `onApply` with the ticked changes in order; when it returns true the list and the box clear and the status reads `Made 1 change.` or `Made n changes.`. `Cancel` clears the list.
- **undo**: after changes are made here, while `canUndo` is true, an `Undo` button with `className="secondary"` calls `onUndo()`; when that returns true the status reads `Changes undone.` and the button goes.

## Shape
The whole file, exactly:
```tsx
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
        <p>Add a Gemini key in Settings to use this.</p>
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
      <p className="hint">Google is sent your request, your food preferences, this week's meals, and every meal with its ingredients, recipe, tags, how many it serves and how long it takes.</p>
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
```

## Out of scope
The prompt, the reading of the answer and the changes themselves (`./bulk.ts`), keeping what Undo needs (the page does).
