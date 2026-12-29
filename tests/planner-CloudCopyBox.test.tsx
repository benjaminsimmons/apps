// @vitest-environment jsdom
import { render, screen, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { CloudCopyBox, TOKEN_WHERE } from '../src/planner/CloudCopyBox.tsx'
import type { CloudCopySettings } from '../src/planner/cloudCopy.ts'

afterEach(cleanup)

describe('planner CloudCopyBox ("Planner: merge a cloud session\'s copy from a private GitHub repo")', () => {
  it('first-use: says what the cloud copy is and where the token is kept, with no Remove button', () => {
    render(<CloudCopyBox settings={null} onSave={() => undefined} />)
    expect(screen.getByRole('heading', { name: 'Claude in the cloud' })).toBeTruthy()
    expect(screen.getByText(/saves its\s+changes to planner-cloud.json in a private GitHub repository/)).toBeTruthy()
    expect(screen.getByText(TOKEN_WHERE)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
  })
  it('save: a repository and token are saved trimmed, and the token box is emptied', async () => {
    const saved: (CloudCopySettings | null)[] = []
    render(<CloudCopyBox settings={null} onSave={(s) => saved.push(s)} />)
    await userEvent.type(screen.getByLabelText('Repository for the cloud copy'), ' octo-org/planner-data ')
    await userEvent.type(screen.getByLabelText('A GitHub token that can read it'), ' tok ')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(saved).toEqual([{ repo: 'octo-org/planner-data', token: 'tok' }])
    expect((screen.getByLabelText('A GitHub token that can read it') as HTMLInputElement).value).toBe('')
    expect(screen.getByText('Saved.')).toBeTruthy()
  })
  it('refuse: a bad repository or a blank token saves nothing and says why', async () => {
    const saved: (CloudCopySettings | null)[] = []
    render(<CloudCopyBox settings={null} onSave={(s) => saved.push(s)} />)
    await userEvent.type(screen.getByLabelText('Repository for the cloud copy'), 'no slash')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Write the repository as owner/name.')).toBeTruthy()
    await userEvent.clear(screen.getByLabelText('Repository for the cloud copy'))
    await userEvent.type(screen.getByLabelText('Repository for the cloud copy'), 'octo-org/planner-data')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('Paste the token into the box first.')).toBeTruthy()
    expect(saved).toEqual([])
  })
  it('read: says how the last read went, a failure as an alert, and nothing before the first read', () => {
    const settings = { repo: 'octo-org/planner-data', token: 'tok' }
    const { rerender } = render(<CloudCopyBox settings={settings} onSave={() => undefined} />)
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(<CloudCopyBox settings={settings} read={{ ok: true, message: 'It was read.', refused: false }} onSave={() => undefined} />)
    expect(screen.getByText('It was read.').getAttribute('role')).toBe('status')
    rerender(<CloudCopyBox settings={settings} read={{ ok: false, message: 'Refused.', refused: true }} onSave={() => undefined} />)
    expect(screen.getByRole('alert').textContent).toBe('Refused.')
  })
  it('remove: with settings saved it names the repository, never the token, and Remove forgets them', async () => {
    const saved: (CloudCopySettings | null)[] = []
    const { container } = render(<CloudCopyBox settings={{ repo: 'octo-org/planner-data', token: 'secret-tok' }} onSave={(s) => saved.push(s)} />)
    expect(screen.getByText('Planner reads the cloud copy from octo-org/planner-data.')).toBeTruthy()
    expect(container.innerHTML).not.toContain('secret-tok')
    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(saved).toEqual([null])
  })
})
