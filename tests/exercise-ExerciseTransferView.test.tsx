// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseTransferView, type ExerciseTransferViewProps } from '../src/exercise/ExerciseTransferView.tsx'

const props = (extra: Partial<ExerciseTransferViewProps> = {}): ExerciseTransferViewProps => ({
  onExport: vi.fn(), onRestore: vi.fn<(text: string) => number | null>(() => 5), message: '', ...extra,
})
const pick = async (name = 'exercise-backup.json', text = '{"version":1}'): Promise<void> => {
  await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File([text], name, { type: 'application/json' }))
}

describe('ExerciseTransferView', () => {
  it('heading', () => {
    render(<ExerciseTransferView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Import and export' }).id).toBe('view-title')
  })
  it('backup', async () => {
    const p = props()
    render(<ExerciseTransferView {...p} />)
    expect(screen.getByText(/^Download a copy of every exercise, plan and logged set\./)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(p.onExport).toHaveBeenCalledTimes(1)
  })
  it('restore-pick', async () => {
    const p = props()
    render(<ExerciseTransferView {...p} />)
    const input = screen.getByLabelText('Choose a backup file') as HTMLInputElement
    expect(input.getAttribute('accept')).toBe('.json,application/json')
    expect(screen.getByText(/^Every exercise, plan and logged set in the backup comes back as it was/)).toBeTruthy()
    await pick()
    await screen.findByText('Restore the exercise plans in exercise-backup.json?')
    expect(p.onRestore).not.toHaveBeenCalled()
    expect(input.value).toBe('')
  })
  it('restore-confirm', async () => {
    const p = props()
    const { container, unmount } = render(<ExerciseTransferView {...p} />)
    await pick()
    await screen.findByRole('button', { name: 'Restore backup' })
    expect(screen.getByRole('button', { name: 'Cancel' }).className).toBe('secondary')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(p.onRestore).not.toHaveBeenCalled()
    expect(container.querySelector('div.confirm')).toBeNull()
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(p.onRestore).toHaveBeenCalledWith('{"version":1}')
    expect(screen.getByRole('status').textContent).toBe('Backup restored: 5 exercises.')
    expect(container.querySelector('div.confirm')).toBeNull()
    unmount()
    render(<ExerciseTransferView {...props({ onRestore: vi.fn<(text: string) => number | null>(() => 1) })} />)
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(screen.getByRole('status').textContent).toBe('Backup restored: 1 exercise.')
  })
  it('restore-failed', async () => {
    const p = props({ onRestore: vi.fn<(text: string) => number | null>(() => null) })
    const { rerender } = render(<ExerciseTransferView {...p} />)
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(screen.queryByRole('alert')).toBeNull()
    rerender(<ExerciseTransferView {...p} message="This file is not a Exercise planner backup." />)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toBe('This file is not a Exercise planner backup.')
    expect(alert.className).toBe('message')
  })
  it('result-here', async () => {
    const { container } = render(<ExerciseTransferView {...props()} />)
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(screen.getByRole('status').previousElementSibling).toBe(screen.getByLabelText('Choose a backup file'))
    await pick()
    await screen.findByRole('button', { name: 'Restore backup' })
    expect(screen.queryByRole('status')).toBeNull()
    expect(container.querySelector('div.confirm')?.nextElementSibling).toBeNull()
  })
  it('schema-link', () => {
    render(<ExerciseTransferView {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'For AI assistants and other apps' })).toBeTruthy()
    expect(screen.getByText(/^This app's backup file follows a published format/)).toBeTruthy()
    const link = screen.getByRole('link', { name: 'The file format (JSON Schema)' })
    expect(link.getAttribute('href')).toBe(window.location.origin + '/schemas/exercise.schema.json')
    expect(link.getAttribute('target')).toBe('_blank')
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('For AI assistants and other apps')).toBe(headings.indexOf('Restore a backup') - 1)
  })
  it('ai-panel', () => {
    render(<ExerciseTransferView {...props({ aiPanel: <p>The panel</p> })} />)
    expect(screen.getByRole('heading', { level: 1 }).nextElementSibling?.textContent).toBe('The panel')
  })
})
