// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseTools, type ExerciseToolsProps } from '../src/exercise/ExerciseTools.tsx'
import { liveTypes } from '../src/exercise/views.ts'
import { sampleData, sampleExercises } from './exercise-fixtures.ts'

const props = (extra: Partial<ExerciseToolsProps> = {}): ExerciseToolsProps => ({
  exercise: sampleExercises()[0], types: liveTypes(sampleData()), onSave: vi.fn((): boolean => true), onDelete: vi.fn(), writeHowTo: null, ...extra,
})

describe('ExerciseTools', () => {
  it('details', () => {
    const { container } = render(<ExerciseTools {...props()} />)
    expect(container.querySelector('details.list-tools > summary')?.textContent).toBe('Change this exercise')
  })
  it('form', () => {
    const { container } = render(<ExerciseTools {...props()} />)
    expect(container.querySelector('details > form.exercise-form')).toBeTruthy()
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Chair squat')
    expect(screen.getByLabelText('Name').id).toBe('edit-exercise-name')
    expect((screen.getByLabelText('Type') as HTMLSelectElement).value).toBe('reps')
    expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Sit down slowly.\nStand up again.')
    expect(screen.getByRole('button', { name: 'Save changes' }).getAttribute('type')).toBe('submit')
  })
  it('saved', async () => {
    const onSave = vi.fn((): boolean => true)
    const { unmount } = render(<ExerciseTools {...props({ onSave })} />)
    await userEvent.clear(screen.getByLabelText('Name'))
    await userEvent.type(screen.getByLabelText('Name'), 'Sit to stand')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(onSave).toHaveBeenCalledWith({ name: 'Sit to stand', typeId: 'reps', howTo: 'Sit down slowly.\nStand up again.' })
    expect(screen.getByRole('status').textContent).toBe('Changes saved.')
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('Sit to stand')
    unmount()
    render(<ExerciseTools {...props({ onSave: vi.fn((): boolean => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('delete-confirm', async () => {
    const p = props()
    render(<ExerciseTools {...p} />)
    const del = screen.getByRole('button', { name: 'Delete exercise' })
    expect(del.className).toBe('danger')
    await userEvent.click(del)
    expect(screen.getByText('Delete this exercise? It comes out of every plan. Your logged sets are kept.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }))
    expect(p.onDelete).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Delete exercise' }))
    const yes = screen.getByRole('button', { name: 'Yes, delete this exercise' })
    expect([yes.className, yes.getAttribute('type')]).toEqual(['danger', 'button'])
    await userEvent.click(yes)
    expect(p.onDelete).toHaveBeenCalledTimes(1)
  })
  it('write-how-to', async () => {
    const writeHowTo = vi.fn(async (): Promise<string> => 'Step one.')
    render(<ExerciseTools {...props({ writeHowTo })} />)
    await userEvent.click(screen.getByText('Change this exercise'))
    if ((screen.getByLabelText('Name') as HTMLInputElement).value === '') await userEvent.type(screen.getByLabelText('Name'), 'Lunge')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect(writeHowTo).toHaveBeenCalled()
    await waitFor(() => expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Step one.'))
  })
})
