import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from '../planner/types.ts'
import { askGemini } from '../shared/gemini.ts'
import { branchDiff } from '../shared/githubDiff.ts'
import { reviewPrompt } from '../planner/geminiReview.ts'

export interface BranchReviewProps {
  task: Task
  /** The repository in Settings, or undefined when none is set. */
  repo: string | undefined
  fetchFn: FetchLike
  geminiKey: string
  /** Saves Gemini's findings on the task; says whether it did. */
  onFindings: (branch: string, findings: string) => boolean
}

/** The "Review the branch with Gemini" button ("Planner: Gemini reviews a task's branch diff"): Planner reads the task's branch diff
 * from the public GitHub repository, with no token, asks Gemini, and saves the findings on the task. Shown only for a task with a branch. */
export function BranchReview({ task, repo, fetchFn, geminiKey, onFindings }: BranchReviewProps): JSX.Element | null {
  const [state, setState] = useState<{ busy: boolean; message: string }>({ busy: false, message: '' })
  const branch = task.branch?.trim() ?? ''
  if (branch === '') return null
  const why = geminiKey === '' ? 'Add your own Gemini key in Settings to have Gemini review the branch.'
    : repo === undefined ? 'Set the repository in Settings to have Gemini review the branch.' : ''
  const review = async (): Promise<void> => {
    setState({ busy: true, message: 'Reading the branch from GitHub, then asking Gemini…' })
    try {
      const findings = await askGemini(fetchFn, geminiKey, reviewPrompt(task, await branchDiff(fetchFn, repo ?? '', branch)))
      setState({ busy: false, message: onFindings(branch, findings) ? 'Gemini\'s findings are saved on the task.' : 'App Builder could not save Gemini\'s findings on the task.' })
    } catch (e) {
      setState({ busy: false, message: e instanceof Error ? e.message : String(e) })
    }
  }
  return (
    <section className="branch-review" aria-label="Gemini's review of the branch">
      <button type="button" className="secondary" disabled={why !== '' || state.busy} onClick={() => { void review() }}>
        {state.busy ? 'Gemini is reviewing…' : 'Review the branch with Gemini'}
      </button>
      <p className="hint">{why !== '' ? why : 'Google is sent the task\'s title, notes and "Done when", and the changes on ' + branch + ' from GitHub. When the task\'s work waits for a review, the findings are its next build review; otherwise they go at the end of the notes.'}</p>
      <p role="status">{state.message}</p>
    </section>
  )
}
