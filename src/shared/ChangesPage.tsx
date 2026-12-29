import type { JSX } from 'react'
import type { Shareable } from './shareParts.ts'
import type { Mark } from './shareReview.ts'
import { changeText, recordName } from './shareText.ts'
import { useBusy } from './useBusy.ts'
import type { ShareState } from './useSharing.ts'

const SAID: Record<Mark['state'], string> = { waiting: 'Waiting', accepted: 'Accepted', refused: 'Refused' }

/** Other people's changes for this person to accept or refuse, and where their own changes stand. */
export function ChangesPage<D>({ app, share }: { app: Shareable<D>; share: ShareState | null }): JSX.Element {
  const { busy, status, error, run } = useBusy()
  const people = [...new Set(share?.review.map((r) => r.email))]
  const deciders = [...new Set(share?.marks.map((m) => m.email))]
  const labels = [...(share?.items ?? []), ...(share?.extras ?? [])]
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Shared changes</h1>
      {people.length + deciders.length === 0 && <p>No changes are waiting. When you choose to decide on someone's changes in Settings, they wait here for you.</p>}
      {share !== null && people.map((email) => {
        const changes = share.review.filter((r) => r.email === email).map((r) => r.change)
        const decide = (which: typeof changes, ok: boolean, what: string) => run(() => share.decide(email, which, ok), '', (ok ? 'Accepted ' : 'Refused ') + what + '.')
        const all = changes.length === 1 ? '1 change' : 'all ' + changes.length + ' changes'
        return (
          <section key={email} aria-label={'Changes from ' + email}>
            <h2>{'From ' + email + ' (' + changes.length + ')'}</h2>
            <p>A refused change goes back to how you have it, for both of you. Something new that you refuse stays with them only.</p>
            <ul className="changes">
              {changes.map((change) => {
                const { title, within, lines } = changeText(app, change, labels)
                return (
                  <li key={change.id}>
                    <strong>{title}</strong>{within !== '' && ' in ' + within}
                    {lines.map((line, i) => <div key={i}>{line}</div>)}
                    <div className="buttons">
                      <button type="button" disabled={busy} aria-label={'Accept ' + title} onClick={() => decide([change], true, title)}>Accept</button>{' '}
                      <button type="button" className="secondary" disabled={busy} aria-label={'Refuse ' + title} onClick={() => decide([change], false, title)}>Refuse</button>
                    </div>
                  </li>
                )
              })}
            </ul>
            {changes.length > 1 && (
              <p>
                <button type="button" disabled={busy} onClick={() => decide(changes, true, all)}>Accept all</button>{' '}
                <button type="button" className="secondary" disabled={busy} onClick={() => decide(changes, false, all)}>Refuse all</button>
              </p>
            )}
          </section>
        )
      })}
      {share !== null && deciders.map((email) => {
        const marks = share.marks.filter((m) => m.email === email)
        const answers = marks.flatMap((m) => m.answer ?? [])
        return (
          <section key={email} aria-label={'Your changes, for ' + email}>
            <h2>{'Your changes, for ' + email}</h2>
            <p>{email + ' decides on these. A refused change has gone back to their version; something new that was refused stays here, only for you.'}</p>
            <ul className="changes">
              {marks.map((m) => (
                <li key={m.state + m.collection + m.id + (m.answer?.at ?? '')}>{recordName(app, m.collection, m.record)} <span className={'share-mark ' + m.state}>{SAID[m.state]}</span></li>
              ))}
            </ul>
            {answers.length > 0 && <button type="button" disabled={busy} onClick={() => run(() => share.seen(email, answers), '', '')}>OK, clear the answers</button>}
          </section>
        )
      })}
      {status !== '' && <p role="status">{status}</p>}
      {error !== '' && <p role="alert" className="message">{error}</p>}
    </section>
  )
}
