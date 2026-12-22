# planner BranchReview.tsx

**File:** `src/planner/BranchReview.tsx`
**Tests:** `tests/planner-BranchReview.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/types.ts`, `src/shared/gemini.ts`, `src/shared/githubDiff.ts`, `src/planner/geminiReview.ts`

## Purpose
The "Review the branch with Gemini" button in Task details ("Planner: Gemini reviews a task's branch diff"). Planner reads the task's branch diff from the public GitHub repository, with no token, asks Gemini, and saves the findings on the task. Gemini is needed for this step only.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
export interface BranchReviewProps { task: Task; repo: string | undefined; fetchFn: FetchLike; geminiKey: string; onFindings: (branch: string, findings: string) => boolean }
export function BranchReview(props: BranchReviewProps): JSX.Element | null
```

## Rules
- **needs**: nothing shows for a task with no branch. A section labelled `Gemini's review of the branch` holds the button; with no Gemini key it says `Add your own Gemini key in Settings to have Gemini review the branch.`, with no repository `Set the repository in Settings to have Gemini review the branch.`, and the button is off; otherwise a hint says what Google is sent and where the findings go.
- **review**: pressing it reads `branchDiff`, asks `askGemini` with `reviewPrompt`, and calls `onFindings(branch, answer)`; a `role="status"` line says `Gemini's findings are saved on the task.`, or `Planner could not save Gemini's findings on the task.` when `onFindings` returns false, or the error's message, and nothing is saved on an error.
- **not-saved**: see review.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
import { askGemini } from '../shared/gemini.ts'
import { branchDiff } from '../shared/githubDiff.ts'
import { reviewPrompt } from './geminiReview.ts'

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
      setState({ busy: false, message: onFindings(branch, findings) ? 'Gemini\'s findings are saved on the task.' : 'Planner could not save Gemini\'s findings on the task.' })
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
```
