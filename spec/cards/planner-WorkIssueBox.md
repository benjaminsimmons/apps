# planner WorkIssueBox.tsx

**File:** `src/planner/WorkIssueBox.tsx`
**Tests:** `tests/planner-WorkIssueBox.test.tsx`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/types.ts`, `src/planner/workIssue.ts`

## Purpose
"Post for a runner that cannot reach Drive" in Task details ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"). Code only: no Gemini.

## Interface
```ts
import type { JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
export interface WorkIssueBoxProps { task: Task; repo: string | undefined; fetchFn: FetchLike }
export function WorkIssueBox(props: WorkIssueBoxProps): JSX.Element | null
```

## Rules
- **shown**: nothing for a task with no work order, no repository, or an Azure DevOps repository. Otherwise a section headed `Post for a runner that cannot reach Drive` says what the issue holds, and offers the link `Open it as a new GitHub issue` (`issueLink`, opening in a new tab) or, when that is null, says to post it with a token.
- **post**: a password box labelled `GitHub token, for this post only (never saved)` and a submit button `Post as a GitHub issue`, off while the box is blank or posting. Posting calls `postIssue`; on success the box is emptied and a `role="status"` line says `Posted as issue #<n>.` with a link `Open the issue`; on failure it says the error's message. The token is kept only in the box.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { useState, type JSX } from 'react'
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
import { issueFor, issueLink, postIssue } from './workIssue.ts'

export interface WorkIssueBoxProps {
  task: Task
  /** The repository in Settings, or undefined when none is set. */
  repo: string | undefined
  fetchFn: FetchLike
}

/** Posts the task's work order as a GitHub issue, for a runner that cannot reach Drive
 * ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"). Shown only for a task with a work order
 * and a GitHub repository. With no token, a link opens GitHub's new-issue page filled in, for Ben to submit; with a token,
 * used for this post only and never saved, Planner posts it. */
export function WorkIssueBox({ task, repo, fetchFn }: WorkIssueBoxProps): JSX.Element | null {
  const [token, setToken] = useState('')
  const [state, setState] = useState<{ busy: boolean; message: string; url?: string }>({ busy: false, message: '' })
  const issue = issueFor(task)
  if (issue === null || repo === undefined || repo.startsWith('dev.azure.com/')) return null
  const link = issueLink(repo, issue)
  const post = async (): Promise<void> => {
    setState({ busy: true, message: 'Posting to GitHub…' })
    try {
      const posted = await postIssue(fetchFn, token, repo, issue)
      setToken('')
      setState({ busy: false, message: 'Posted as issue #' + posted.number + '.', url: posted.url })
    } catch (e) {
      setState({ busy: false, message: e instanceof Error ? e.message : String(e) })
    }
  }
  return (
    <section className="work-issue" aria-labelledby={'work-issue-' + task.id}>
      <h3 id={'work-issue-' + task.id}>Post for a runner that cannot reach Drive</h3>
      <p className="hint">The work order goes on a GitHub issue in {repo}, with the task's notes, spec cards and your decisions, for a runner such as Claude in the cloud.</p>
      {link === null ? <p className="hint">This work order is too long for a link: post it with a token.</p> : (
        <p><a href={link} target="_blank" rel="noreferrer">Open it as a new GitHub issue</a>: GitHub opens with the issue filled in, and you press Submit there.</p>
      )}
      <form onSubmit={(e) => { e.preventDefault(); void post() }}>
        <label htmlFor={'work-issue-token-' + task.id}>GitHub token, for this post only (never saved)</label>{' '}
        <input id={'work-issue-token-' + task.id} type="password" autoComplete="off" value={token} onChange={(e) => { setToken(e.target.value) }} />{' '}
        <button type="submit" disabled={state.busy || token.trim() === ''}>Post as a GitHub issue</button>
      </form>
      <p role="status">{state.message}{state.url !== undefined && <> <a href={state.url} target="_blank" rel="noreferrer">Open the issue</a></>}</p>
    </section>
  )
}
```
