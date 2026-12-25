// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { WorkIssueBox } from '../src/planner/WorkIssueBox.tsx'
import { sampleTask } from './planner-fixtures.ts'
import { reviewedTask } from './planner-work-fixtures.ts'

afterEach(cleanup)
const posted: FetchLike = async () => ({ ok: true, status: 201, text: async () => '', json: async () => ({ number: 7, html_url: 'https://github.com/octo-org/planner/issues/7' }) })

describe('planner WorkIssueBox ("Planner: post work orders as GitHub issues for runners that cannot reach Drive")', () => {
  it('shown: only for a task with a work order and a GitHub repository, with the filled-in link', () => {
    const { container, rerender } = render(<WorkIssueBox task={sampleTask('a', 'tasks')} repo="octo-org/planner" fetchFn={posted} />)
    expect(container.innerHTML).toBe('')
    rerender(<WorkIssueBox task={reviewedTask()} repo="dev.azure.com/org/p/_git/r" fetchFn={posted} />)
    expect(container.innerHTML).toBe('')
    rerender(<WorkIssueBox task={reviewedTask()} repo="octo-org/planner" fetchFn={posted} />)
    expect(screen.getByRole('link', { name: 'Open it as a new GitHub issue' }).getAttribute('href')).toMatch(/^https:\/\/github\.com\/octo-org\/planner\/issues\/new\?title=Work%20order/)
  })
  it('post: with a token, posts the issue, says its number with a link, and forgets the token', async () => {
    render(<WorkIssueBox task={reviewedTask()} repo="octo-org/planner" fetchFn={posted} />)
    const box = screen.getByLabelText('GitHub token, for this post only (never saved)') as HTMLInputElement
    expect((screen.getByRole('button', { name: 'Post as a GitHub issue' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.change(box, { target: { value: 'made-up-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Post as a GitHub issue' }))
    expect(await screen.findByText('Posted as issue #7.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open the issue' }).getAttribute('href')).toBe('https://github.com/octo-org/planner/issues/7')
    expect([box.value, box.type]).toEqual(['', 'password'])
  })
})
