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
      <p>{'Type the other person\'s Google address and press Share. Google emails them a link: they open it, press Accept and choose the file Google shows them. They can see everything in your ' + props.appName + ', but never change your file. Your changes and theirs are merged, and the most recent change wins. If you stop sharing later, what they already have stays with them.'}</p>
      {ended.map(({ email: address }) => (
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
      sharing.accept(fileId, props.from).then(props.onAccepted, (e: unknown) => { setError(errorText(e)); setBusy(false) })
    }
    body = (
      <>
        <p>{(props.from === '' ? 'Someone' : props.from) + ' is sharing their ' + props.appName + ' with you. Press Accept, then choose the file Google shows you. Their changes then show up here. Everything in your ' + props.appName + ' is shared back with them, so yours show up for them too.'}</p>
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
