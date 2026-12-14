# menu MenuTransferView.tsx

**File:** `src/menu/MenuTransferView.tsx`
**Tests:** `tests/menu-MenuTransferView.test.tsx`
**Depends on:** none

## Purpose
Backing up every meal and the week to one file, and restoring it, for example on another phone.

## Interface
```ts
import type { JSX, ReactNode } from 'react'

export interface MenuTransferViewProps {
  onExport: () => void
  /** The number of meals restored, or null when the file is not a backup (the page then shows why). */
  onRestore: (text: string) => number | null
  /** Why the last restore failed (the page's message), or '' when nothing failed. */
  message: string
  /** The Ask an AI panel, shown straight after the heading; left out in tests that do not need it. */
  aiPanel?: ReactNode
}

export function MenuTransferView(props: MenuTransferViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Import and export`.
- **ai-panel**: when `aiPanel` is given it is rendered straight after the `<h1>`, before `Back up`.
- **backup**: `<h2>` reading `Back up`, a `<p>` reading `Download a copy of every meal and this week's plan. Keep it somewhere safe, such as your email or a cloud folder.`, and a `type="button"` button `Download backup` that calls `onExport`.
- **restore-pick**: `<h2>` reading `Restore a backup`, a `<p>` reading `Every meal in the backup comes back as it was, and so does its week. Meals you have here that are not in the backup are kept.`, a visible `<label htmlFor="menu-restore-file">` reading `Choose a backup file` and `<input id="menu-restore-file" type="file" accept=".json,application/json">`. Choosing a file reads it with `file.text()` and keeps the text and the file's name; it does not restore yet. The input is then emptied (`event.target.value = ''`).
- **restore-confirm**: while a file is waiting, a `<div className="confirm">` shows a `<p>` reading `Restore the meals in ` + the file name + `?`, a `type="button"` button `Restore backup` and a `type="button"` button `Cancel` with `className="secondary"`. `Restore backup` calls `onRestore(text)`; when that gives a number `n`, the result reads `Backup restored: 1 meal.` or `Backup restored: n meals.` in a `<p role="status">`. Either button closes the confirmation.
- **restore-failed**: when `onRestore` gives null, the result is `props.message` in a `<p role="alert" className="message">`, read when the page renders (the page sets it during the call); nothing shows while it is `''`.
- **result-here**: the result sits straight after the confirmation, or after the file input when no confirmation is open, so it is on screen on a phone. Choosing another file clears it.
- **schema-link**: straight after the backup button(s) and before the `Restore a backup` heading, `<h2>` reading `For AI assistants and other apps`, a `<p>` reading `This app's backup file follows a published format, so an AI assistant or another app can write a file that this app restores. Give it this link:`, and a link reading `The file format (JSON Schema)` with `href` `import.meta.env.BASE_URL + 'schemas/menu.schema.json'`, `target="_blank"` and `rel="noreferrer"`.

## Shape
```tsx
import { useState, type ChangeEvent, type JSX } from 'react'

export function MenuTransferView(props: MenuTransferViewProps): JSX.Element {
  const [waiting, setWaiting] = useState<{ name: string; text: string } | null>(null)
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null)
  const pickBackup = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file === undefined) return
    setResult(null)
    file.text().then((text) => setWaiting({ name: file.name, text }), () => undefined)
  }
  const restore = () => {
    if (waiting === null) return
    const n = props.onRestore(waiting.text)
    setWaiting(null)
    setResult(n === null ? { text: '', failed: true } : { text: n === 1 ? 'Backup restored: 1 meal.' : 'Backup restored: ' + n + ' meals.', failed: false })
  }
  const line = result === null ? null : result.failed
    ? (props.message === '' ? null : <p role="alert" className="message">{props.message}</p>)
    : <p role="status">{result.text}</p>
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Import and export</h1>
      {props.aiPanel}
      <h2>Back up</h2>
      <p>Download a copy of every meal and this week's plan. Keep it somewhere safe, such as your email or a cloud folder.</p>
      <button type="button" onClick={props.onExport}>Download backup</button>
      <h2>Restore a backup</h2>
      <p>Every meal in the backup comes back as it was, and so does its week. Meals you have here that are not in the backup are kept.</p>
      <label htmlFor="menu-restore-file">Choose a backup file</label>
      <input id="menu-restore-file" type="file" accept=".json,application/json" onChange={pickBackup} />
      {waiting !== null && (
        <div className="confirm">
          <p>{'Restore the meals in ' + waiting.name + '?'}</p>
          <button type="button" onClick={restore}>Restore backup</button>
          <button type="button" className="secondary" onClick={() => setWaiting(null)}>Cancel</button>
        </div>
      )}
      {line}
    </section>
  )
}
```

## Out of scope
Reading the backup (the page does that through `onRestore`), importing meals written by Claude.
