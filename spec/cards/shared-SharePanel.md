# shared SharePanel.tsx

**File:** `src/shared/SharePanel.tsx`
**Tests:** `tests/shared-SharePanel.test.tsx`
**Depends on:** `src/shared/sharing.ts`

## Purpose
The buttons for sharing an app with another person through Google Drive (#282 (Apps: share an app with another
person through Google Drive, merged automatically)). `SharePanel` sits in an app's Settings: type the other
person's Google address and press Share; see who it is shared with, and stop sharing with one of them; see whose
changes come in; and press Sync now to bring their latest changes in straight away rather than waiting for the
check every minute. `AcceptShareView` is the page the emailed invite link opens: one Accept button, which opens
Google's file picker on the shared file.

## Interface
```ts
import type { JSX } from 'react'
import type { Sharing, SharingApi } from './sharing.ts'

export interface SharePanelProps {
  appName: string
  /** Null when the app is not saving to Google Drive. */
  sharing: SharingApi | null
  /** When the other people's changes were last brought in; null before the first time. */
  syncedAt: Date | null
  onSyncNow: () => void
}
export function SharePanel(props: SharePanelProps): JSX.Element

export interface AcceptShareViewProps {
  appName: string
  sharing: SharingApi | null
  /** The shared file's id and the sharer's address, from the invite link; '' when missing. */
  fileId: string
  from: string
  /** Called after a successful accept, with the new sharing. */
  onAccepted: (sharing: Sharing) => void
}
export function AcceptShareView(props: AcceptShareViewProps): JSX.Element

/** `10:42` for a time of 10:42 in the morning: hours and minutes, two digits each, 24-hour clock. */
export function syncTime(at: Date): string
```

## Rules
- **panel-no-drive**: with `sharing` null, `SharePanel` is a `<section aria-labelledby="share-title">` holding `<h2 id="share-title">Share with someone</h2>` and the paragraph `Sharing works through Google Drive. Choose Google Drive above, then come back here.`, and nothing else.
- **panel-intro**: with `sharing`, under the same heading, the paragraph `Type the other person's Google address and press Share. Google emails them a link: they open it, press Accept and choose the file Google shows them. They can see your ` + appName + `, but never change your file. Your changes and theirs are merged, and the most recent change wins.`
- **panel-form**: a `<form>` with `<label htmlFor="share-email">Their Google address</label>`, an `<input id="share-email" type="email" autoComplete="off">` and a submit button `Share`. Submitting calls `sharing.share(value)` (the default form action is prevented). While a call is running every button in the panel is disabled, and `<p role="status">` reads `Sharing with ` + the address + `. This takes a few seconds.` (#305 (Menu planner sharing: the Share panel does not update after Stop sharing): the Drive calls take several seconds, and without this nothing on screen showed they were running). On success the input is cleared, the lists show the new sharing, and `<p role="status">` reads `Shared with ` + the address + `. Google has emailed them a link.`; on failure `<p role="alert" className="message">` shows the error's message.
- **panel-lists**: on first show the panel calls `sharing.load()` once, and again each time `syncedAt` changes, because the check that brings changes in can also end a share (#308 (Menu planner sharing: end the share on both sides when the other person stops)). When `sharedWith` is not empty, `<h3>Shared with</h3>` and a `<ul>` with one `<li>` per sharee: the address, then a button `Stop sharing` with `aria-label` `Stop sharing with ` + address. Pressing it calls `sharing.stop(address)`; while it runs every button is disabled and the status reads `Stopping sharing with ` + address + `. This takes a few seconds.`; on success the lists show the new sharing and the status reads `Stopped sharing with ` + address + `. Their changes no longer come in here either.`, because stopping ends sharing both ways. When `partners` is not empty, `<h3>You see changes from</h3>` and a `<ul>` with one `<li>` per partner address.
- **panel-ended**: for each address in the sharing's `ended`, after the intro paragraph, a `<p className="message">` reading address + ` stopped sharing their ` + appName + `, so sharing with them has ended. What came in from them before stays here.` and then a button `OK` with `aria-label` `OK, ` + address + ` stopped sharing`. Pressing it calls `sharing.dismiss(address)`, with every button disabled while it runs, and the lists show the result; no status is shown.
- **panel-sync**: when `partners` or `sharedWith` is not empty, a button `Sync now` that calls `onSyncNow`, and, when `syncedAt` is not null, `<p>Last synced at ` + `syncTime(syncedAt)` + `</p>` after it.
- **sync-time**: `syncTime(new Date(2026, 11, 13, 9, 5))` is `'09:05'`, in the browser's own time.
- **accept-page**: `AcceptShareView` is a `<section aria-labelledby="view-title">` with `<h1 id="view-title">Accept a shared ` + appName + `</h1>`.
- **accept-no-drive**: with `sharing` null, only the paragraph `To accept, choose Google Drive in Settings first, signed in with your own Google account, then open the link again.`
- **accept-no-file**: with `fileId` '', only the paragraph `This link is missing the shared file. Ask them to share it again.`
- **accept**: otherwise the paragraph `<from, or Someone when from is ''> is sharing their ` + appName + ` with you. Press Accept, then choose the file Google shows you. Their changes then show up here, and yours show up for them.`, then a button `Accept`. Pressing it disables the button and calls `sharing.accept(fileId)`; on success it calls `onAccepted` with the result; on failure it enables the button again and shows the error's message in `<p role="alert" className="message">`.

## Shape
The whole file, exactly:
```tsx
import { useEffect, useState, type FormEvent, type JSX } from 'react'
import type { Sharing, SharingApi } from './sharing.ts'

export interface SharePanelProps {
  appName: string
  /** Null when the app is not saving to Google Drive. */
  sharing: SharingApi | null
  /** When the other people's changes were last brought in; null before the first time. */
  syncedAt: Date | null
  onSyncNow: () => void
}

/** `10:42` for a time of 10:42 in the morning: hours and minutes, two digits each, 24-hour clock. */
export function syncTime(at: Date): string {
  return String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0')
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}

export function SharePanel(props: SharePanelProps): JSX.Element {
  const { sharing } = props
  const [list, setList] = useState<Sharing | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    if (sharing === null) return
    let cancelled = false
    sharing.load().then((s) => { if (!cancelled) setList(s) }, (e: unknown) => { if (!cancelled) setError(errorText(e)) })
    return () => { cancelled = true }
  }, [sharing, props.syncedAt])

  if (sharing === null) {
    return (
      <section aria-labelledby="share-title">
        <h2 id="share-title">Share with someone</h2>
        <p>Sharing works through Google Drive. Choose Google Drive above, then come back here.</p>
      </section>
    )
  }

  const run = (call: () => Promise<Sharing>, working: string, done: string, after?: () => void) => {
    setBusy(true)
    setStatus(working)
    setError('')
    call().then(
      (s) => { setList(s); setStatus(done); after?.(); setBusy(false) },
      (e: unknown) => { setStatus(''); setError(errorText(e)); setBusy(false) },
    )
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const address = email.trim()
    run(() => sharing.share(address), 'Sharing with ' + address + '. This takes a few seconds.', 'Shared with ' + address + '. Google has emailed them a link.', () => setEmail(''))
  }
  const sharedWith = list?.sharedWith ?? []
  const partners = list?.partners ?? []
  const ended = list?.ended ?? []

  return (
    <section aria-labelledby="share-title">
      <h2 id="share-title">Share with someone</h2>
      <p>{'Type the other person\'s Google address and press Share. Google emails them a link: they open it, press Accept and choose the file Google shows them. They can see your ' + props.appName + ', but never change your file. Your changes and theirs are merged, and the most recent change wins.'}</p>
      {ended.map((address) => (
        <p key={address} className="message">
          {address + ' stopped sharing their ' + props.appName + ', so sharing with them has ended. What came in from them before stays here.'}{' '}
          <button type="button" disabled={busy} aria-label={'OK, ' + address + ' stopped sharing'} onClick={() => run(() => sharing.dismiss(address), '', '')}>OK</button>
        </p>
      ))}
      <form onSubmit={submit}>
        <label htmlFor="share-email">Their Google address</label>
        <input id="share-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button type="submit" disabled={busy}>Share</button>
      </form>
      {sharedWith.length > 0 && (
        <>
          <h3>Shared with</h3>
          <ul>
            {sharedWith.map((s) => (
              <li key={s.email}>
                {s.email}{' '}
                <button type="button" className="secondary" disabled={busy} aria-label={'Stop sharing with ' + s.email} onClick={() => run(() => sharing.stop(s.email), 'Stopping sharing with ' + s.email + '. This takes a few seconds.', 'Stopped sharing with ' + s.email + '. Their changes no longer come in here either.')}>Stop sharing</button>
              </li>
            ))}
          </ul>
        </>
      )}
      {partners.length > 0 && (
        <>
          <h3>You see changes from</h3>
          <ul>
            {partners.map((p) => <li key={p.email}>{p.email}</li>)}
          </ul>
        </>
      )}
      {(sharedWith.length > 0 || partners.length > 0) && (
        <>
          <button type="button" disabled={busy} onClick={props.onSyncNow}>Sync now</button>
          {props.syncedAt !== null && <p>{'Last synced at ' + syncTime(props.syncedAt)}</p>}
        </>
      )}
      {status !== '' && <p role="status">{status}</p>}
      {error !== '' && <p role="alert" className="message">{error}</p>}
    </section>
  )
}

export interface AcceptShareViewProps {
  appName: string
  sharing: SharingApi | null
  /** The shared file's id and the sharer's address, from the invite link; '' when missing. */
  fileId: string
  from: string
  /** Called after a successful accept, with the new sharing. */
  onAccepted: (sharing: Sharing) => void
}

export function AcceptShareView(props: AcceptShareViewProps): JSX.Element {
  const { sharing, fileId } = props
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  let body: JSX.Element
  if (sharing === null) {
    body = <p>To accept, choose Google Drive in Settings first, signed in with your own Google account, then open the link again.</p>
  } else if (fileId === '') {
    body = <p>This link is missing the shared file. Ask them to share it again.</p>
  } else {
    const accept = () => {
      setBusy(true)
      setError('')
      sharing.accept(fileId).then(props.onAccepted, (e: unknown) => { setError(errorText(e)); setBusy(false) })
    }
    body = (
      <>
        <p>{(props.from === '' ? 'Someone' : props.from) + ' is sharing their ' + props.appName + ' with you. Press Accept, then choose the file Google shows you. Their changes then show up here, and yours show up for them.'}</p>
        <button type="button" disabled={busy} onClick={accept}>Accept</button>
        {error !== '' && <p role="alert" className="message">{error}</p>}
      </>
    )
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">{'Accept a shared ' + props.appName}</h1>
      {body}
    </section>
  )
}
```

## Out of scope
Making the Drive calls (`src/shared/sharing.ts`) and bringing the other people's changes in (the app's own load
hook, for example `src/menu/useMenu.ts`).
