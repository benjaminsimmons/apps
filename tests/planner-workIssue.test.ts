import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { issueFor, issueLink, LINK_LIMIT, postIssue } from '../src/planner/workIssue.ts'
import { sampleTask } from './planner-fixtures.ts'
import { decision, reviewedTask } from './planner-work-fixtures.ts'

/** A stand-in for GitHub's create-issue address: it keeps each request and answers `status` with `body`. */
function github(status: number, body: unknown, sent: { url: string; init: Parameters<FetchLike>[1] }[] = []): FetchLike {
  return async (url, init) => {
    sent.push({ url, init })
    return { ok: status < 300, status, text: async () => '', json: async () => body }
  }
}
/** The json block in an issue body, read as the cloud runner reads it (spec/cloud_issue.py: the fenced json block). */
const block = (body: string): Record<string, unknown> => JSON.parse(/^```json[ \t]*\n([\s\S]*?)^```[ \t]*$/m.exec(body)![1]) as Record<string, unknown>

describe('planner workIssue ("Planner: post work orders as GitHub issues for runners that cannot reach Drive")', () => {
  it('issue: a work order becomes an issue titled for the task, whose json block holds the task, its notes, cards, Ben\'s decisions and the work', async () => {
    const base = reviewedTask()
    const t = { ...base, notes: 'Use the runner\'s defaults.', specCards: 'planner-AgentsPage\nplanner-agentSettings', decisions: [decision(base.work!.documents[0], 'send back')] }
    const sent: { url: string; init: Parameters<FetchLike>[1] }[] = []
    const posted = await postIssue(github(201, { number: 12, html_url: 'https://github.com/octo-org/planner/issues/12' }, sent), ' made-up-token ', 'octo-org/planner', issueFor(t)!)
    expect(posted).toEqual({ number: 12, url: 'https://github.com/octo-org/planner/issues/12' })
    expect(sent).toHaveLength(1)
    expect([sent[0].url, sent[0].init?.method, sent[0].init?.headers?.Authorization]).toEqual(['https://api.github.com/repos/octo-org/planner/issues', 'POST', 'Bearer made-up-token'])
    const issue = JSON.parse(sent[0].init!.body!) as { title: string; body: string }
    expect(issue.title).toBe('Work order: Add the Agents page')
    expect(issue.body.startsWith('The work order for the Planner task "Add the Agents page", posted from App Builder for a runner that cannot reach Drive.')).toBe(true)
    expect(block(issue.body)).toEqual({ task: 'Add the Agents page', notes: t.notes, specCards: t.specCards, decisions: t.decisions, work: t.work })
  })
  it('optional: notes, cards and decisions are left out when the task has none; a task with no work order is no issue', () => {
    const t = reviewedTask({ notes: '' })
    expect(Object.keys(block(issueFor(t)!.body))).toEqual(['task', 'work'])
    expect(issueFor(sampleTask('a', 'tasks'))).toBeNull()
  })
  it('link: GitHub\'s new-issue page filled in, for Ben to submit with no token; none for Azure DevOps or an issue too long for an address', () => {
    const issue = issueFor(reviewedTask())!
    const link = issueLink('octo-org/planner', issue)!
    const url = new URL(link)
    expect([url.origin + url.pathname, url.searchParams.get('title'), url.searchParams.get('body')]).toEqual(['https://github.com/octo-org/planner/issues/new', issue.title, issue.body])
    expect(issueLink('dev.azure.com/org/p/_git/r', issue)).toBeNull()
    expect(issueLink('octo-org/planner', { ...issue, body: 'x'.repeat(LINK_LIMIT) })).toBeNull()
  })
  it('errors: each failure says what to do and never shows the token', async () => {
    const issue = issueFor(reviewedTask())!
    const fails = async (status: number) => postIssue(github(status, {}), 'secret-token', 'octo-org/planner', issue).catch((e: Error) => e.message)
    expect(await fails(401)).toBe('GitHub did not accept the token. Check it, and that it has not expired.')
    expect(await fails(403)).toBe('The token cannot write issues in octo-org/planner, or issues are switched off there.')
    expect(await fails(500)).toBe('GitHub could not post the issue (500). Try again later.')
    for (const s of [401, 403, 500]) expect(await fails(s)).not.toContain('secret-token')
    const sent: { url: string; init: Parameters<FetchLike>[1] }[] = []
    await expect(postIssue(github(201, {}, sent), ' ', 'octo-org/planner', issue)).rejects.toThrow('Paste a GitHub token')
    await expect(postIssue(github(201, {}, sent), 't', 'dev.azure.com/org/p/_git/r', issue)).rejects.toThrow('only to a GitHub repository')
    expect(sent).toEqual([])
  })
})
