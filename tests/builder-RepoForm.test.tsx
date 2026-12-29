// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { RepoForm } from '../src/builder/RepoForm.tsx'

it('code-links ("Planner: link a task\'s spec cards and branch"): saves the repository, removes it when blank, and says neither when it could not be read', async () => {
  const onRepo = vi.fn(() => true)
  const { rerender } = render(<RepoForm repo="octo/planner" onRepo={onRepo} />)
  const box = screen.getByLabelText('Repository') as HTMLInputElement
  expect(box.value).toBe('octo/planner')
  await userEvent.clear(box)
  await userEvent.type(box, 'https://github.com/octo/other{Enter}')
  expect(onRepo).toHaveBeenCalledWith('https://github.com/octo/other')
  expect(screen.getByRole('status').textContent).toBe('Repository saved.')
  await userEvent.clear(box)
  await userEvent.click(screen.getByRole('button', { name: 'Save repository' }))
  expect(onRepo).toHaveBeenLastCalledWith('')
  expect(screen.getByRole('status').textContent).toBe('Repository removed.')
  rerender(<RepoForm repo="octo/planner" onRepo={() => false} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save repository' }))
  expect(screen.queryByRole('status')).toBeNull()
})
