import type { JSX } from 'react'
import { useBusy } from './useBusy.ts'
import type { ShareState } from './useSharing.ts'

export interface AcceptShareViewProps {
  appName: string
  share: ShareState | null
  /** The shared file's id and the sharer's address, from the invite link; '' when missing. */
  fileId: string
  from: string
  /** Called after a successful accept. */
  onAccepted: () => void
}

/** The page an invite link opens. */
export function AcceptShareView({ appName, share, fileId, from, onAccepted }: AcceptShareViewProps): JSX.Element {
  const { busy, error, run } = useBusy()
  let body: JSX.Element
  if (share === null) body = <p>To accept, choose Google Drive in Settings first, signed in with your own Google account, then open the link again.</p>
  else if (fileId === '') body = <p>This link is missing the shared file. Ask them to share it again.</p>
  else {
    body = (
      <>
        <p>{(from === '' ? 'Someone' : from) + ' is sharing part of their ' + appName + ' with you. Press Accept, then choose the file Google shows you. What they share then shows up here, and your changes to it go back to them. Nothing else of yours is shared unless you tick it in Settings.'}</p>
        <button type="button" disabled={busy} onClick={() => run(() => share.accept(fileId, from), '', '', onAccepted)}>Accept</button>
        {error !== '' && <p role="alert" className="message">{error}</p>}
      </>
    )
  }
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">{'Accept a shared ' + appName}</h1>
      {body}
    </section>
  )
}
