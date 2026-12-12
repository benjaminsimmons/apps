// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LibraryView, type LibraryViewProps } from '../src/exercise/LibraryView.tsx'
import { liveExercises, liveTypes } from '../src/exercise/views.ts'
import { sampleData, sampleExercise } from './exercise-fixtures.ts'

const d = sampleData()
const props = (extra: Partial<LibraryViewProps> = {}): LibraryViewProps => ({
  exercises: liveExercises(d), types: liveTypes(d), typeName: (id: string): string => d.types.find((t) => t.id === id)?.name ?? '',
  onAdd: vi.fn((): boolean => true), writeHowTo: null, suggest: null, onAddSuggested: vi.fn((): boolean => true), ...extra,
})

describe('LibraryView', () => {
  it('heading', () => {
    render(<LibraryView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Exercises' }).id).toBe('view-title')
    expect(screen.getByText(/^Your exercise library\./).className).toBe('subtitle')
  })
  it('empty', () => {
    const { container } = render(<LibraryView {...props({ exercises: [] })} />)
    const link = screen.getByRole('link', { name: 'start from a template' })
    expect(link.getAttribute('href')).toBe('#/exercise/templates')
    expect(link.parentElement?.className).toBe('empty')
    expect(link.parentElement?.textContent).toBe('No exercises yet. Add one below, or start from a template.')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('list', () => {
    const exercises = [sampleExercise('a b', 'Arm circles', 'reps'), ...liveExercises(d).slice(0, 2)]
    const { container } = render(<LibraryView {...props({ exercises })} />)
    const links = Array.from(container.querySelectorAll('ul.exercise-list > li > a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['Arm circles', 'Brisk walk', 'Chair squat'])
    expect(links.map((a) => a.querySelector('.count')?.textContent)).toEqual(['Strength', 'Walk', 'Strength'])
    expect(links[0].getAttribute('href')).toBe('#/exercise/library/a%20b')
  })
  it('add', async () => {
    const onAdd = vi.fn((): boolean => true)
    const { container } = render(<LibraryView {...props({ onAdd })} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Add an exercise' }).nextElementSibling).toBe(container.querySelector('form.exercise-form'))
    expect((screen.getByLabelText('Type') as HTMLSelectElement).value).toBe('hold')
    expect(screen.getByLabelText('Name').id).toBe('new-exercise-name')
    await userEvent.type(screen.getByLabelText('Name'), 'Wall sit')
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }))
    expect(onAdd).toHaveBeenCalledWith({ name: 'Wall sit', typeId: 'hold', howTo: '' })
    expect((screen.getByLabelText('Name') as HTMLInputElement).value).toBe('')
  })
  it('no-types', () => {
    const { container } = render(<LibraryView {...props({ types: [] })} />)
    expect(container.querySelector('form')).toBeNull()
    const link = screen.getByRole('link', { name: 'Exercise types' })
    expect(link.getAttribute('href')).toBe('#/exercise/types')
    expect(link.parentElement?.textContent).toBe('Add an exercise type first, under Exercise types.')
  })
  it('suggest', async () => {
    const bug = { name: 'Dead bug', typeId: 'reps', why: '', howTo: '' }
    const onAddSuggested = vi.fn((): boolean => true)
    const { container, unmount } = render(<LibraryView {...props({ suggest: async () => [bug], onAddSuggested })} />)
    const form = container.querySelector('details.draft-plan')?.previousElementSibling
    expect(form?.tagName).toBe('FORM')
    await userEvent.click(screen.getByText('Find exercises with Gemini'))
    await userEvent.type(screen.getByLabelText('What are you looking for?'), 'core')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Dead bug' }))
    expect(onAddSuggested).toHaveBeenCalledWith(bug)
    unmount()
    const { unmount: unmount2 } = render(<LibraryView {...props({ suggest: null })} />)
    expect(screen.getByText('Find exercises with Gemini')).toBeTruthy()
    expect(screen.getByText('To get exercise ideas from Gemini, add your own Gemini key in Settings.')).toBeTruthy()
    unmount2()
    render(<LibraryView {...props({ types: [], suggest: async () => [bug] })} />)
    expect(screen.queryByText('Find exercises with Gemini')).toBeNull()
  })
  it('write-how-to', async () => {
    const writeHowTo = vi.fn(async (): Promise<string> => 'Step one.')
    render(<LibraryView {...props({ writeHowTo })} />)
    if ((screen.getByLabelText('Name') as HTMLInputElement).value === '') await userEvent.type(screen.getByLabelText('Name'), 'Lunge')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    expect(writeHowTo).toHaveBeenCalled()
    await waitFor(() => expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Step one.'))
  })
})
