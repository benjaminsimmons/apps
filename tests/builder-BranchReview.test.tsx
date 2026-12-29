// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { BranchReview } from '../src/builder/BranchReview.tsx'
import { sampleTask } from './planner-fixtures.ts'

afterEach(cleanup)
const task = sampleTask('a', 'tasks', { title: 'Add the Agents page', branch: 'ai-dev-planner' })
const REPO = 'https://api.github.com/repos/octo-org/planner'

/** GitHub and Gemini both stood in for: the diff of one file, and Gemini's one finding. */
const mocked = (asked: string[]): FetchLike => async (url, init) => {
  asked.push(url)
  const body = url === REPO ? { default_branch: 'main' }
    : url.startsWith(REPO + '/compare/') ? { files: [{ filename: 'a.ts', status: 'modified', additions: 1, deletions: 0, patch: '+x' }] }
    : { candidates: [{ content: { parts: [{ text: '- a.ts: x is never used.' }] } }] }
  void init
  return { ok: true, status: 200, text: async () => '', json: async () => body }
}

describe('planner BranchReview ("Planner: Gemini reviews a task\'s branch diff")', () => {
  it('review: reads the diff from GitHub, asks Gemini with it, and saves the findings', async () => {
    const asked: string[] = []
    const onFindings = vi.fn(() => true)
    render(<BranchReview task={task} repo="octo-org/planner" fetchFn={mocked(asked)} geminiKey="k" onFindings={onFindings} />)
    fireEvent.click(screen.getByRole('button', { name: 'Review the branch with Gemini' }))
    expect(await screen.findByText('Gemini\'s findings are saved on the task.')).toBeTruthy()
    expect(onFindings).toHaveBeenCalledWith('ai-dev-planner', '- a.ts: x is never used.')
    expect(asked).toEqual([REPO, REPO + '/compare/main...ai-dev-planner', expect.stringContaining('generativelanguage.googleapis.com')])
  })
  it('needs: no branch shows nothing; no key or no repository says what to set, with the button off', () => {
    const { container, rerender } = render(<BranchReview task={sampleTask('b', 'tasks')} repo="octo-org/planner" fetchFn={mocked([])} geminiKey="k" onFindings={() => true} />)
    expect(container.innerHTML).toBe('')
    rerender(<BranchReview task={task} repo="octo-org/planner" fetchFn={mocked([])} geminiKey="" onFindings={() => true} />)
    expect(screen.getByText('Add your own Gemini key in Settings to have Gemini review the branch.')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Review the branch with Gemini' }) as HTMLButtonElement).disabled).toBe(true)
    rerender(<BranchReview task={task} repo={undefined} fetchFn={mocked([])} geminiKey="k" onFindings={() => true} />)
    expect(screen.getByText('Set the repository in Settings to have Gemini review the branch.')).toBeTruthy()
  })
  it('error: a GitHub failure is shown, and nothing is saved', async () => {
    const onFindings = vi.fn(() => true)
    const fail: FetchLike = async () => ({ ok: false, status: 404, text: async () => '', json: async () => ({}) })
    render(<BranchReview task={task} repo="octo-org/planner" fetchFn={fail} geminiKey="k" onFindings={onFindings} />)
    fireEvent.click(screen.getByRole('button', { name: 'Review the branch with Gemini' }))
    expect(await screen.findByText(/GitHub shows no repository octo-org\/planner/)).toBeTruthy()
    expect(onFindings).not.toHaveBeenCalled()
  })
  it('not-saved: when the findings cannot be saved, the page says so', async () => {
    render(<BranchReview task={task} repo="octo-org/planner" fetchFn={mocked([])} geminiKey="k" onFindings={() => false} />)
    fireEvent.click(screen.getByRole('button', { name: 'Review the branch with Gemini' }))
    expect(await screen.findByText('App Builder could not save Gemini\'s findings on the task.')).toBeTruthy()
  })
})
