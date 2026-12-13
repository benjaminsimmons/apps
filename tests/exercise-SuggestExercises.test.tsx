// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SUGGEST_CAUTION, SUGGEST_NO_KEY, SUGGEST_WRITE_FIRST, SuggestExercises, type SuggestExercisesProps } from '../src/exercise/SuggestExercises.tsx'
import type { SuggestedExercise } from '../src/exercise/suggest.ts'

const BUG: SuggestedExercise = { name: 'Dead bug', typeId: 'reps', why: 'Works the deep core without bending the spine.', howTo: 'Lie on your back.\nTip: Breathe out.' }
const BRIDGE: SuggestedExercise = { name: 'Glute bridge', typeId: 'reps', why: '', howTo: '' }
const props = (extra: Partial<SuggestExercisesProps> = {}): SuggestExercisesProps => ({
  suggest: vi.fn(async (): Promise<SuggestedExercise[]> => [BUG, BRIDGE]),
  typeName: (id: string) => (id === 'reps' ? 'Strength' : ''),
  onAdd: vi.fn((): boolean => true), ...extra,
})
const open = async () => { await userEvent.click(screen.getByText('Find exercises with Gemini')) }
const ask = async (text: string) => {
  await userEvent.type(screen.getByLabelText('What are you looking for?'), text)
  await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
}

describe('SuggestExercises', () => {
  it('panel', () => {
    const { container } = render(<SuggestExercises {...props()} />)
    const details = container.querySelector('details.draft-plan')
    expect(details?.querySelector('summary')?.textContent).toBe('Find exercises with Gemini')
    expect(details?.querySelector('p.hint')?.textContent).toBe(SUGGEST_CAUTION)
    const box = screen.getByLabelText('What are you looking for?')
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('suggest-exercises')
    expect(box.closest('div.field')).toBeTruthy()
  })
  it('no-key', () => {
    render(<SuggestExercises {...props({ suggest: null })} />)
    expect(screen.getByText(SUGGEST_NO_KEY)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Ask Gemini', hidden: true })).toBeNull()
  })
  it('ask', async () => {
    const suggest = vi.fn(async (): Promise<SuggestedExercise[]> => [BUG])
    render(<SuggestExercises {...props({ suggest })} />)
    await open()
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(suggest).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe(SUGGEST_WRITE_FIRST)
    await ask('instead of sit-ups')
    expect(suggest).toHaveBeenCalledWith('instead of sit-ups')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Dead bug' })).toBeTruthy())
    suggest.mockImplementationOnce(async () => [BRIDGE])
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Glute bridge' })).toBeTruthy())
    expect(screen.queryByRole('heading', { name: 'Dead bug' })).toBeNull()
  })
  it('ask-fails', async () => {
    let finish: (e: SuggestedExercise[]) => void = () => undefined
    const slow = vi.fn(() => new Promise<SuggestedExercise[]>((resolve) => { finish = resolve }))
    const { unmount } = render(<SuggestExercises {...props({ suggest: slow })} />)
    await open()
    await ask('core')
    expect((screen.getByRole('button', { name: 'Asking…' }) as HTMLButtonElement).disabled).toBe(true)
    finish([])
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask Gemini' })).toBeTruthy())
    unmount()
    render(<SuggestExercises {...props({ suggest: vi.fn(async (): Promise<SuggestedExercise[]> => { throw new Error('Gemini is busy.') }) })} />)
    await open()
    await ask('core')
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Gemini is busy.'))
  })
  it('results', async () => {
    const { container } = render(<SuggestExercises {...props()} />)
    await open()
    await ask('core')
    await waitFor(() => expect(container.querySelector('div.draft-result')).toBeTruthy())
    expect(Array.from(container.querySelectorAll('div.draft-result h2')).map((h) => h.textContent)).toEqual(['Dead bug', 'Glute bridge'])
    expect(Array.from(container.querySelectorAll('div.draft-result p.hint')).map((p) => p.textContent)).toEqual(['Strength · Works the deep core without bending the spine.', 'Strength'])
    expect(container.querySelectorAll('ul.draft-items')).toHaveLength(1)
    expect(Array.from(container.querySelectorAll('ul.draft-items li')).map((li) => li.textContent)).toEqual(['Lie on your back.', 'Tip: Breathe out.'])
    expect(screen.getByRole('button', { name: 'Add Dead bug' }).getAttribute('type')).toBe('button')
    expect(screen.getByRole('button', { name: 'Add Glute bridge' })).toBeTruthy()
  })
  it('add', async () => {
    const onAdd = vi.fn((e: SuggestedExercise): boolean => e.name === 'Dead bug')
    render(<SuggestExercises {...props({ onAdd })} />)
    await open()
    await ask('core')
    await userEvent.click(await screen.findByRole('button', { name: 'Add Dead bug' }))
    expect(onAdd).toHaveBeenCalledWith(BUG)
    expect(screen.queryByRole('button', { name: 'Add Dead bug' })).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Added to your exercises.')
    await userEvent.click(screen.getByRole('button', { name: 'Add Glute bridge' }))
    expect(screen.getByRole('button', { name: 'Add Glute bridge' })).toBeTruthy()
  })
})
