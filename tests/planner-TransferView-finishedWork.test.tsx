// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, expect, it, vi } from 'vitest'
import { TransferView } from '../src/planner/TransferView.tsx'

afterEach(cleanup)
it('backup: it is always made, and says how many documents of finished work are not in it', async () => {
  const onExportJson = vi.fn<() => Promise<number>>().mockResolvedValueOnce(2).mockResolvedValueOnce(0)
  render(<TransferView appUrl="x" defaultList="Tasks" onExportJson={onExportJson} onExportCsv={vi.fn()} onRestore={vi.fn()} onImport={vi.fn()} />)
  await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
  expect((await screen.findByRole('alert')).textContent).toContain('not the text of 2 documents of finished work')
  await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
  expect(screen.queryByRole('alert')).toBeNull()
})
