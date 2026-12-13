// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseForm, HOWTO_CHECK, HOWTO_NAME_FIRST, HOWTO_NO_KEY, type ExerciseFormProps } from '../src/exercise/ExerciseForm.tsx'
import type { ExerciseInput } from '../src/exercise/library.ts'
import { liveTypes } from '../src/exercise/views.ts'
import { sampleData } from './exercise-fixtures.ts'

const START: ExerciseInput = { name: '', typeId: 'hold', howTo: '' }
const props = (extra: Partial<ExerciseFormProps> = {}): ExerciseFormProps => ({
  idPrefix: 'new-exercise', start: START, types: liveTypes(sampleData()), submitLabel: 'Add exercise', onSave: vi.fn((): boolean => true), resetOnSave: true, writeHowTo: null, ...extra,
})
const box = (label: string): HTMLInputElement => screen.getByLabelText(label) as HTMLInputElement

describe('ExerciseForm', () => {
  it('form', () => {
    const { container } = render(<ExerciseForm {...props()} />)
    const form = container.querySelector('form.exercise-form')
    expect(form?.querySelectorAll(':scope > div.field')).toHaveLength(3)
    const button = screen.getByRole('button', { name: 'Add exercise' })
    expect(button.getAttribute('type')).toBe('submit')
    expect(form?.lastElementChild).toBe(button)
  })
  it('fields', () => {
    const { container } = render(<ExerciseForm {...props({ start: { name: 'Chair squat', typeId: 'reps', howTo: 'Sit.\nStand.' } })} />)
    expect(box('Name').id).toBe('new-exercise-name')
    expect(box('Name').value).toBe('Chair squat')
    const type = screen.getByLabelText('Type') as HTMLSelectElement
    expect(type.id).toBe('new-exercise-type')
    expect(type.value).toBe('reps')
    expect(Array.from(type.options).map((o) => [o.value, o.textContent])).toEqual([['hold', 'Hold'], ['reps', 'Strength'], ['walk', 'Walk'], ['weights', 'Weights']])
    const howTo = screen.getByLabelText('How to do it')
    expect(howTo.tagName).toBe('TEXTAREA')
    expect(howTo.id).toBe('new-exercise-howto')
    expect((howTo as HTMLTextAreaElement).value).toBe('Sit.\nStand.')
    expect(container.querySelector('[required]')).toBeNull()
  })
  it('save', async () => {
    const onSave = vi.fn((): boolean => true)
    render(<ExerciseForm {...props({ onSave })} />)
    await userEvent.type(box('Name'), 'Wall sit')
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'hold')
    await userEvent.type(screen.getByLabelText('How to do it'), 'Lean on a wall.')
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }))
    expect(onSave).toHaveBeenCalledWith({ name: 'Wall sit', typeId: 'hold', howTo: 'Lean on a wall.' })
    expect(box('Name').value).toBe('')
    expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('')
  })
  it('keep', async () => {
    const { unmount } = render(<ExerciseForm {...props({ onSave: vi.fn((): boolean => false) })} />)
    await userEvent.type(box('Name'), 'Lunge{Enter}')
    expect(box('Name').value).toBe('Lunge')
    unmount()
    render(<ExerciseForm {...props({ idPrefix: 'edit', resetOnSave: false })} />)
    await userEvent.type(box('Name'), 'Lunge{Enter}')
    expect(box('Name').value).toBe('Lunge')
  })
  it('write-button', () => {
    const { container, unmount } = render(<ExerciseForm {...props()} />)
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
    expect(container.querySelector('p.hint')?.textContent).toBe(HOWTO_NO_KEY)
    unmount()
    const r = render(<ExerciseForm {...props({ writeHowTo: vi.fn(async () => 'Sit.') })} />)
    const button = screen.getByRole('button', { name: 'Write with Gemini' })
    expect(button.getAttribute('type')).toBe('button')
    expect(button.className).toBe('secondary')
    expect(button.closest('div.field')).toBe(screen.getByLabelText('How to do it').closest('div.field'))
    expect(r.container.querySelector('p.hint')).toBeNull()
  })
  it('write', async () => {
    const writeHowTo = vi.fn(async (): Promise<string> => 'Stand with your back to a wall.\nTip: Keep breathing.')
    const onSave = vi.fn((): boolean => true)
    render(<ExerciseForm {...props({ writeHowTo, onSave })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect(writeHowTo).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(HOWTO_NAME_FIRST)
    await userEvent.type(box('Name'), '  Wall sit ')
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'hold')
    await userEvent.type(screen.getByLabelText('How to do it'), 'Old text.')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect(writeHowTo).toHaveBeenCalledWith('Wall sit', 'hold')
    await waitFor(() => expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Stand with your back to a wall.\nTip: Keep breathing.'))
    expect(screen.getByRole('status').textContent).toBe(HOWTO_CHECK)
    expect(screen.getByRole('status').closest('div.field')).toBe(screen.getByLabelText('How to do it').closest('div.field'))
    expect(onSave).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }))
    expect(onSave).toHaveBeenCalledWith({ name: '  Wall sit ', typeId: 'hold', howTo: 'Stand with your back to a wall.\nTip: Keep breathing.' })
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('write-fails', async () => {
    let finish: (text: string) => void = () => undefined
    const slow = vi.fn(() => new Promise<string>((resolve) => { finish = resolve }))
    const { unmount } = render(<ExerciseForm {...props({ writeHowTo: slow })} />)
    await userEvent.type(box('Name'), 'Lunge')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect((screen.getByRole('button', { name: 'Writing…' }) as HTMLButtonElement).disabled).toBe(true)
    finish('Step.')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Write with Gemini' })).toBeTruthy())
    unmount()
    render(<ExerciseForm {...props({ writeHowTo: vi.fn(async (): Promise<string> => { throw new Error('Gemini is busy.') }) })} />)
    await userEvent.type(box('Name'), 'Lunge')
    await userEvent.type(screen.getByLabelText('How to do it'), 'Mine.')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Gemini is busy.'))
    expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Mine.')
  })
})
