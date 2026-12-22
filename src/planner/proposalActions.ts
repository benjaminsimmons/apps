import type { ProposalChange } from './types.ts'
import type { Change } from './usePlanner.ts'
import { acceptProposal, addProposal, dismissProposal } from './proposals.ts'

export interface ProposalActions {
  /** Claude's call: proposes a change to a setting, a task layout or a saved search, with the reason, for the person to accept. */
  propose(change: ProposalChange, why: string): boolean
  acceptProposal(proposalId: string): boolean
  dismissProposal(proposalId: string): boolean
}

/** The actions on Claude's proposals ("Let Claude propose a change to settings, layouts or saved searches, which you accept in the app"). */
export function proposalActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): ProposalActions {
  return {
    propose(change, why) {
      return run((data, now) => addProposal(data, change, why, newId(), now))
    },
    acceptProposal(proposalId) {
      return run((data, now) => acceptProposal(data, proposalId, now, newId))
    },
    dismissProposal(proposalId) {
      return run((data, now) => dismissProposal(data, proposalId, now))
    },
  }
}
