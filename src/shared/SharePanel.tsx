import { useState, type JSX } from 'react'
import { PersonShare } from './PersonShare.tsx'
import type { Choice } from './shareParts.ts'
import type { ShareState } from './useSharing.ts'
import { useBusy } from './useBusy.ts'

export interface SharePanelProps {
  appName: string
  /** Null when the app is not saving to Google Drive. */
  share: ShareState | null
  /** When the other people's changes were last brought in; null before the first time. */
  syncedAt: Date | null
  onSyncNow: () => void
}

/** `10:42` for a time of 10:42 in the morning: hours and minutes, two digits each, 24-hour clock. */
export function syncTime(at: Date): string {
  return String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0')
}

const NOTHING: Choice = { all: false, keys: [] }

/** Sharing with other people, in an app's Settings: who gets what, and whose changes count. */
export function SharePanel({ appName, share, syncedAt, onSyncNow }: SharePanelProps): JSX.Element {
  const [email, setEmail] = useState('')
  const [made, setMade] = useState(0)
  const { busy, status, error, run } = useBusy()
  if (share === null) {
    return (
      <section aria-labelledby="share-title">
        <h2 id="share-title">Share with someone</h2>
        <p>Sharing works through Google Drive. Choose Google Drive above, then come back here.</p>
      </section>
    )
  }
  const { list, items, extras } = share
  const sharedWith = list?.sharedWith ?? []
  const partners = (list?.partners ?? []).map((p) => p.email)
  const same = (a: string) => (b: string) => a.toLowerCase() === b.toLowerCase()
  const decidedBy = (address: string) => share.decidedBy.find((d) => same(address)(d.email))?.email ?? ''
  const address = email.trim()
  const invited = 'Shared with ' + address + '. Google has emailed them a link.'
  return (
    <section aria-labelledby="share-title">
      <h2 id="share-title">Share with someone</h2>
      <p>{'Choose what someone else gets from your ' + appName + '. Google emails them a link: they open it, press Accept and choose the file Google shows them. They never change your file. Their changes come in here, straight away or once you accept them.'}</p>
      {(list?.ended ?? []).map(({ email: who }) => (
        <p key={who} className="message">
          {who + ' stopped sharing their ' + appName + ', so sharing with them has ended. What came in from them before stays here.'}{' '}
          <button type="button" disabled={busy} aria-label={'OK, ' + who + ' stopped sharing'} onClick={() => run(() => share.dismiss(who), '', '')}>OK</button>
        </p>
      ))}
      {sharedWith.length > 0 && <h3>Shared with</h3>}
      {sharedWith.map((s) => (
        <details key={s.email} className="share-person">
          <summary>{s.email}</summary>
          {!partners.some(same(s.email)) && <p>Nothing has come back from them yet. When they accept, Google emails you a link to accept theirs, so their changes can come in here.</p>}
          {s.terms === undefined && <p>{'They get everything in your ' + appName + ', from before you could choose. If you change it, Google emails them a new link to accept.'}</p>}
          {share.apart.filter((a) => same(s.email)(a.email)).map((a) => (
            <p key="apart">{'They share this with you too, but you have your own: ' + a.labels.join(', ') + '. Tick it here to keep one between you.'}</p>
          ))}
          <PersonShare key={JSON.stringify([s.terms?.choice, s.terms?.decide])} items={items} extras={extras} choice={s.terms?.choice ?? { all: true, keys: extras.map((e) => e.key) }} decide={s.terms?.decide ?? false}
            decidedBy={decidedBy(s.email)} busy={busy} button={'Save for ' + s.email}
            onSave={(choice, decide) => run(() => share.share(s.email, choice, decide), 'Saving. This takes a few seconds.', 'Saved what ' + s.email + ' gets.')} />
          <button type="button" className="secondary" disabled={busy} aria-label={'Stop sharing with ' + s.email}
            onClick={() => run(() => share.stop(s.email), 'Stopping sharing with ' + s.email + '. This takes a few seconds.', 'Stopped sharing with ' + s.email + '. What they already have stays with them, and their changes no longer come in here.')}>Stop sharing</button>
        </details>
      ))}
      {partners.length > 0 && <p>{'You get changes from ' + partners.join(', ') + '.'}</p>}
      {sharedWith.length + partners.length > 0 && (
        <p>
          <button type="button" disabled={busy} onClick={onSyncNow}>Sync now</button>{' '}
          {syncedAt !== null && 'Last synced at ' + syncTime(syncedAt)}
        </p>
      )}
      <h3>Someone new</h3>
      <label htmlFor="share-email">Their Google address</label>
      <input id="share-email" type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
      <PersonShare key={'new' + made} items={items} extras={extras} choice={NOTHING} decide={false} decidedBy="" busy={busy} button="Share"
        onSave={(choice, decide) => run(() => share.share(address, choice, decide), 'Sharing with ' + address + '. This takes a few seconds.', invited, () => { setEmail(''); setMade(made + 1) })} />
      {status !== '' && <p role="status">{status}</p>}
      {error !== '' && <p role="alert" className="message">{error}</p>}
    </section>
  )
}
