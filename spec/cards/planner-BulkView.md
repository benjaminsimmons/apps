# planner BulkView.tsx

**File:** `src/planner/BulkView.tsx`
**Tests:** `tests/planner-BulkView.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/bulk.ts`

## Purpose
The "Change in bulk" page (Planner: bulk changes by asking Gemini, approved before they run): the person types what
should change in plain words, Gemini answers with changes Planner knows how to make, the page lists them with tick
boxes, and nothing changes until the person presses "Make these changes". One Undo then reverses the lot.

## Interface
```ts
import type { JSX } from 'react'
import type { DateString, PlannerData } from './types.ts'
import type { BulkAction } from './bulk.ts'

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

export function BulkView(props: BulkViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Change in bulk` and a `<p>` reading `Ask for a change across your lists in plain words, such as "merge the Old list into Home" or "delete every done task older than a month". Gemini suggests the changes, and nothing changes until you approve them.`
- **no-key**: when `hasGeminiKey` is false, only a `<p>` reading `Add a Gemini key in Settings to use this.` follows; no form.
- **ask**: otherwise a `<form className="bulk-ask">` with a visible `<label htmlFor="bulk-request">` reading `What should change?`, a `<textarea id="bulk-request">` and `<button type="submit">` reading `Ask Gemini`, then a `<p className="hint">` reading `Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields. Attachment folders are not sent.` Submitting calls `preventDefault()`; with blank text it does nothing. Otherwise it calls `ask(bulkPrompt(text, data, today))` and reads the answer with `parseBulk(answer, data)`. While waiting, the button is disabled and reads `Asking Gemini…`.
- **error**: when `ask` throws, or the answer cannot be read, a `<p role="alert">` shows the error's message, and the request stays in the box.
- **review**: when the answer has changes, an `<h2>` reading `Gemini suggests`, then a `<ul className="bulk-actions">` with one `<li>` per change, in order, each holding `<input type="checkbox" id={'bulk-' + index}>` ticked when `startsTicked(change)`, and a `<label htmlFor>` reading `describeBulk(change, data)`. Then a `<div className="bulk-buttons">` with `<button type="button">` reading `Make these changes`, disabled when nothing is ticked, and `<button type="button" className="secondary">` reading `Cancel`, which clears the suggestions. A `<p className="hint">` before the list reads `Deletions start unticked: tick one to include it.` when any change starts unticked.
- **none**: when the answer has no changes, a `<p role="status">` reading `Gemini found nothing to change.`
- **apply**: `Make these changes` calls `onApply` with the ticked changes, in order. When it returns true, the suggestions and the request clear and a `<p role="status">` reads `Made 3 changes.` (`Made 1 change.` for one). When it returns false, the suggestions stay.
- **undo**: while `canUndo` is true and the last thing done here was a change, a `<button type="button" className="secondary">` reading `Undo` follows that status. It calls `onUndo`; when that returns true, the status reads `Changes undone.` and the Undo button goes.
- **propose** ("Allow Gemini to alter settings"): the opening paragraph adds that Gemini can also propose a change to a setting, a task layout or a saved search, which waits in Settings; the sent-to-Google hint adds settings, task layouts and saved searches. After Make these changes, the status counts proposals apart: `Made N change(s).` for the rest, then `Proposed N change(s), which wait(s) in Settings under Proposed changes until you press Accept.`, each part only when above 0.

## Shape
```tsx
const send = async (event: FormEvent) => {
  event.preventDefault()
  if (text.trim() === '') return
  setBusy(true); setError(''); setStatus('')
  try {
    const found = parseBulk(await props.ask(bulkPrompt(text, props.data, props.today)), props.data)
    setChanges(found); setTicked(found.map(startsTicked))
    if (found.length === 0) setStatus('Gemini found nothing to change.')
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e))
  } finally {
    setBusy(false)
  }
}
```

## Out of scope
Asking Gemini itself (the page passes `ask`), undoing more than the last bulk change, Undo for other changes.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
      setStatus(`Made ${selected.length} change${selected.length === 1 ? '' : 's'}.`)
=======
      const proposed = selected.filter((c) => c.kind === 'propose').length
      const made = selected.length - proposed
      setStatus([
        made > 0 ? `Made ${made} change${made === 1 ? '' : 's'}.` : '',
        proposed > 0 ? `Proposed ${proposed} change${proposed === 1 ? ', which waits' : 's, which wait'} in Settings under Proposed changes until you press Accept.` : '',
      ].filter((t) => t !== '').join(' '))
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p>Ask for a change across your lists in plain words, such as "merge the Old list into Home" or "delete every done task older than a month". Gemini suggests the changes, and nothing changes until you approve them.</p>
=======
      <p>Ask for a change across your lists in plain words, such as "merge the Old list into Home" or "delete every done task older than a month". Gemini suggests the changes, and nothing changes until you approve them. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it.</p>
>>>>>>> REPLACE
<<<<<<< SEARCH
      <p className="hint">Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields. Attachment folders are not sent.</p>
=======
      <p className="hint">Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, and your settings, task layouts and saved searches. Attachment folders are not sent.</p>
>>>>>>> REPLACE
```
