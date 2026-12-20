// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LibraryPage, type LibraryPageProps } from '../src/exercise/LibraryPage.tsx'
import type { ExerciseData } from '../src/exercise/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './exercise-fixtures.ts'
import { usePageData } from './exercise-page-data.ts'

const from = sampleData()
function Page({ onData, ...rest }: { onData?: (d: ExerciseData) => void } & Partial<LibraryPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <LibraryPage data={data} exerciseId={null} today="2027-01-04" actions={actions} geminiKey="" fetchFn={geminiReply('')} onDeleted={() => undefined} {...rest} />
}

describe('LibraryPage', () => {
  it('missing', () => {
    render(<Page exerciseId="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Exercise not found' })).toBeTruthy()
    expect(screen.getByText('This exercise no longer exists.')).toBeTruthy()
  })
  it('add', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page onData={onData} />)
    expect(screen.queryByRole('button', { name: 'Write with Gemini' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Name'), 'Wall sit')
    await userEvent.click(screen.getByRole('button', { name: 'Add exercise' }))
    expect(onData.mock.lastCall?.[0].exercises.at(-1)?.name).toBe('Wall sit')
  })
  it('suggest', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    const bug = '[{"name":"Dead bug","type":"strength","why":"Works the deep core.","howTo":["Lie on your back."]}]'
    render(<Page onData={onData} geminiKey="k" fetchFn={geminiReply(bug)} />)
    await userEvent.click(screen.getByText('Find exercises with Gemini'))
    await userEvent.type(screen.getByLabelText('What are you looking for?'), 'core')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Add Dead bug' }))
    expect(onData.mock.lastCall?.[0].exercises.at(-1)).toMatchObject({ name: 'Dead bug', typeId: 'reps', howTo: 'Lie on your back.' })
  })
  it('how-to', async () => {
    const asked: string[] = []
    render(<Page geminiKey="k" fetchFn={geminiReply('1. Sit on the floor.', asked)} />)
    await userEvent.type(screen.getByLabelText('Name'), 'Seated leg lift')
    await userEvent.selectOptions(screen.getByLabelText('Type'), 'hold')
    await userEvent.click(screen.getByRole('button', { name: 'Write with Gemini' }))
    await vi.waitFor(() => expect((screen.getByLabelText('How to do it') as HTMLTextAreaElement).value).toBe('Sit on the floor.'))
    expect(asked[0]).toContain('The exercise: Seated leg lift (Hold, counted in seconds)')
  })
  it('exercise', async () => {
    const onDeleted = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page exerciseId="squat" onData={onData} onDeleted={onDeleted} />)
    expect(screen.getByText('Type: Strength')).toBeTruthy()
    expect(document.querySelector('p.trend-summary')?.textContent).toBe('From 8 reps on Mon 28 Dec to 12 reps on Mon 4 Jan. Best: 12 reps.')
    await userEvent.type(document.getElementById('log-here-0-reps') as HTMLInputElement, '11')
    await userEvent.click(screen.getByRole('button', { name: 'Save sets' }))
    expect(onData.mock.lastCall?.[0].logs.at(-1)).toMatchObject({ date: '2027-01-04', exerciseId: 'squat', sets: [{ reps: 11 }] })
    await userEvent.click(screen.getByText('Change this exercise'))
    await userEvent.click(screen.getByRole('button', { name: 'Delete exercise' }))
    expect(onDeleted).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this exercise' }))
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(onData.mock.lastCall?.[0].exercises.find((e) => e.id === 'squat')?.deleted).toBe(true)
  })
})
