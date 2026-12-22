# planner workIssue.ts

**File:** `src/planner/workIssue.ts`
**Tests:** `tests/planner-workIssue.test.ts`
**Depends on:** `src/shared/driveStore.ts`, `src/planner/types.ts`, `src/shared/githubDiff.ts`

## Purpose
A task's work order as a GitHub issue, for a runner that cannot reach Drive, such as Claude in a cloud session ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"). The body holds one fenced json block as `spec/cloud_issue.py` and `spec/cloud-runner.md` read it.

## Interface
```ts
import type { FetchLike } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
export interface WorkIssue { title: string; body: string }
export const LINK_LIMIT: number
export function issueFor(task: Task): WorkIssue | null
export function issueLink(repo: string, issue: WorkIssue): string | null
export function postIssue(fetchFn: FetchLike, token: string, repo: string, issue: WorkIssue): Promise<{ number: number; url: string }>
```

## Rules
- **issue**: the title is `Work order: <task title>`; the body is one line saying it is the work order for the Planner task, posted for a runner that cannot reach Drive, and that the latest json block, here or in a trusted comment, is the work order; then a fenced `json` block (two-space JSON) of `task` (the exact title), `notes`, `specCards` and `decisions` (as Planner stores them), and `work`.
- **optional**: `notes` and `specCards` are left out when blank, `decisions` when there are none; a task with no work order gives `null`.
- **link**: `issueLink` is `https://github.com/<repo>/issues/new?title=…&body=…` (each URL-encoded), or `null` for an Azure DevOps repository or an address over `LINK_LIMIT` (8,000) characters.
- **post**: `postIssue` POSTs `{ title, body }` to `https://api.github.com/repos/<repo>/issues` with `Authorization: Bearer <token trimmed>`, and returns the reply's `number` and `html_url`.
- **errors**: an Azure DevOps repository or a blank token throws before any request; a thrown fetch is `GITHUB_UNREACHABLE`; 401 says the token was not accepted; 403 or 404 says the token cannot write issues there; other failures give the status; an unreadable answer says so. No message holds the token.

## Exact code
Tested in a scratch copy; the runner applies it.

````
/** A task's work order as a GitHub issue, for a runner that cannot reach Drive, such as Claude in a cloud session
 * ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"). The body holds one fenced json block,
 * { task, work } with the task's notes, spec cards and Ben's decisions when it has them, as `spec/cloud_issue.py` reads it. */
import type { FetchLike, FetchReply } from '../shared/driveStore.ts'
import type { Task } from './types.ts'
import { GITHUB_API, GITHUB_UNREACHABLE } from '../shared/githubDiff.ts'

export interface WorkIssue {
  title: string
  body: string
}

/** The longest new-issue address offered as a link; a longer work order is posted with a token instead. */
export const LINK_LIMIT = 8000

/** The issue the task's work order becomes, or null for a task with no work order. */
export function issueFor(task: Task): WorkIssue | null {
  if (task.work === undefined) return null
  const block: Record<string, unknown> = { task: task.title }
  if (task.notes.trim() !== '') block.notes = task.notes
  if (task.specCards !== undefined && task.specCards.trim() !== '') block.specCards = task.specCards
  if (task.decisions !== undefined && task.decisions.length > 0) block.decisions = task.decisions
  block.work = task.work
  const intro = 'The work order for the Planner task "' + task.title + '", posted from Planner for a runner that cannot reach Drive. '
    + 'The latest json block, here or in a comment by a trusted author, is the work order.'
  return { title: 'Work order: ' + task.title, body: intro + '\n\n```json\n' + JSON.stringify(block, null, 2) + '\n```\n' }
}

/** GitHub's new-issue page with the issue filled in, for Ben to submit himself with no token; null for a repository
 * that is not on GitHub, or an issue too long for an address. */
export function issueLink(repo: string, issue: WorkIssue): string | null {
  if (repo.startsWith('dev.azure.com/')) return null
  const url = 'https://github.com/' + repo + '/issues/new?title=' + encodeURIComponent(issue.title) + '&body=' + encodeURIComponent(issue.body)
  return url.length > LINK_LIMIT ? null : url
}

/** Posts the issue to the GitHub repository `repo` (owner/name) with `token`, used for this post only, and returns its number
 * and address. Each failure throws with a message to show; the token is never part of one. */
export async function postIssue(fetchFn: FetchLike, token: string, repo: string, issue: WorkIssue): Promise<{ number: number; url: string }> {
  if (repo.startsWith('dev.azure.com/')) throw new Error('A work order can be posted only to a GitHub repository.')
  if (token.trim() === '') throw new Error('Paste a GitHub token that can write issues in ' + repo + ' first.')
  let reply: FetchReply
  try {
    reply = await fetchFn(GITHUB_API + repo + '/issues', {
      method: 'POST',
      headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token.trim(), 'Content-Type': 'application/json' },
      body: JSON.stringify(issue),
    })
  } catch {
    throw new Error(GITHUB_UNREACHABLE)
  }
  if (reply.status === 401) throw new Error('GitHub did not accept the token. Check it, and that it has not expired.')
  if (reply.status === 403 || reply.status === 404) throw new Error('The token cannot write issues in ' + repo + ', or issues are switched off there.')
  if (!reply.ok) throw new Error('GitHub could not post the issue (' + reply.status + '). Try again later.')
  const body = await reply.json().catch(() => null) as { number?: unknown; html_url?: unknown } | null
  if (body === null || typeof body.number !== 'number' || typeof body.html_url !== 'string') throw new Error('GitHub posted the issue but sent an answer Planner cannot read.')
  return { number: body.number, url: body.html_url }
}
````
