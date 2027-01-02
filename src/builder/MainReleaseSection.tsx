/** Release to main on Waiting for you ("Build queue: work orders approved on the test site are queued for release to main,
 * with one approval for the release"): the tasks waiting for main, and one Approve for all of them. */
import type { JSX } from 'react'
import type { MainRelease } from '../planner/mainRelease.ts'

export interface MainReleaseSectionProps {
  release: MainRelease
  onApprove: () => boolean
}

export function MainReleaseSection({ release: { queued, held, fixing, stopped, out, approved }, onApprove }: MainReleaseSectionProps): JSX.Element {
  const are = (titles: string[]) => titles.join(', ') + (titles.length === 1 ? ' is' : ' are')
  return (
    <section aria-labelledby="waiting-main">
      <h2 id="waiting-main">Release to main ({queued.length})</h2>
      {queued.length === 0 ? <p className="empty">Nothing waits to go to main.</p> : <>
        <ul className="waiting-tasks">{queued.map((t) => <li key={t}>{t}</li>)}</ul>
        {held.length > 0 && <p>{'Held: ' + are(held) + ' on the test site for your review. Approve or send ' + (held.length === 1 ? 'it' : 'them') + ' back first.'}</p>}
        {fixing.length > 0 && <p>{'Held: ' + are(fixing) + ' being fixed or checked. Nothing for you to do: ' + (fixing.length === 1 ? 'it comes' : 'they come') + ' back to Work to approve when ready.'}</p>}
        {stopped.length > 0 && <p>{'Held: ' + are(stopped) + ' stopped. Press Try again under Stopped.'}</p>}
        {out.length > 0 && <p>{'Held: ' + are(out) + ' out of the queue and not finished. Press Start work under Taken out of the queue.'}</p>}
        {held.length > 0 || fixing.length > 0 || stopped.length > 0 || out.length > 0 ? null
          : approved ? <p>Approved: the runner releases it to main on its next pass.</p>
            : <button type="button" onClick={() => onApprove()}>Approve the release to main</button>}
      </>}
    </section>
  )
}
