// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReleaseNoteForm } from '../src/planner/ReleaseNoteForm.tsx'

describe('ReleaseNoteForm', () => {
  it('summary: it offers to write a note when there is none, and to change it when there is one', () => {
    const { container, rerender } = render(<ReleaseNoteForm taskId="shed" title="Sort shed" note="" onSave={vi.fn(() => true)} />)
    expect(container.querySelector('details.release-note > summary')?.textContent).toBe('Write a release note')
    rerender(<ReleaseNoteForm taskId="shed" title="Sort shed" note="The shed has shelves now." onSave={vi.fn(() => true)} />)
    expect(container.querySelector('details.release-note > summary')?.textContent).toBe('Change the release note')
  })
  it('form: a box named for the task, holding the saved note, with no browser validation, and a named save button', () => {
    render(<ReleaseNoteForm taskId="shed" title="Sort shed" note="The shed has shelves now." onSave={vi.fn(() => true)} />)
    const box = screen.getByLabelText('Release note: Sort shed') as HTMLTextAreaElement
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('release-note-shed')
    expect(box.value).toBe('The shed has shelves now.')
    expect(box.hasAttribute('maxlength') || box.hasAttribute('required')).toBe(false)
    expect(screen.getByRole('button', { name: 'Save release note: Sort shed' }).textContent).toBe('Save release note')
  })
  it('save: it saves the text as typed and says so until the form changes again', async () => {
    const onSave = vi.fn(() => true)
    render(<ReleaseNoteForm taskId="shed" title="Sort shed" note="" onSave={onSave} />)
    await userEvent.type(screen.getByLabelText('Release note: Sort shed'), 'Shelves are up.')
    await userEvent.click(screen.getByRole('button', { name: 'Save release note: Sort shed' }))
    expect(onSave).toHaveBeenCalledWith('shed', 'Shelves are up.')
    expect(screen.getByRole('status').textContent).toBe('Release note saved.')
    await userEvent.type(screen.getByLabelText('Release note: Sort shed'), ' More.')
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('save: when saving fails, no status shows', async () => {
    render(<ReleaseNoteForm taskId="shed" title="Sort shed" note="" onSave={vi.fn(() => false)} />)
    await userEvent.type(screen.getByLabelText('Release note: Sort shed'), 'x')
    await userEvent.click(screen.getByRole('button', { name: 'Save release note: Sort shed' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
})
