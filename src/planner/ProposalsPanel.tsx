import type { JSX } from 'react'
import type { PlannerData } from './types.ts'
import { describeProposal, liveProposals, proposedBy } from './proposals.ts'

export interface ProposalsPanelProps {
  data: PlannerData
  onAccept: (proposalId: string) => void
  onDismiss: (proposalId: string) => void
}

/** The changes Claude or Gemini proposes to settings, task layouts and saved searches, each made only when the person presses Accept. */
export function ProposalsPanel(props: ProposalsPanelProps): JSX.Element {
  const proposals = liveProposals(props.data)
  return (
    <section aria-labelledby="proposals-title">
      <h2 id="proposals-title">Proposed changes</h2>
      {proposals.length === 0
        ? <p>No changes are proposed. When Claude or Gemini proposes a change to a setting, a task layout or a saved search, it waits here and changes nothing until you press Accept.</p>
        : (
          <ul className="proposals">
            {proposals.map((p) => {
              const what = describeProposal(props.data, p)
              const who = proposedBy(p)
              return (
                <li key={p.id}>
                  <p>{what}</p>
                  <p className="hint">Proposed by {who}.{p.why !== '' && ` ${who}'s reason: ${p.why}`}</p>
                  <div className="choices">
                    <button type="button" aria-label={`Accept: ${what}`} onClick={() => props.onAccept(p.id)}>Accept</button>
                    <button type="button" className="secondary" aria-label={`Dismiss: ${what}`} onClick={() => props.onDismiss(p.id)}>Dismiss</button>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
    </section>
  )
}
