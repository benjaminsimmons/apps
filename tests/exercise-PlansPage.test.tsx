// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlansPage, type PlansPageProps } from '../src/exercise/PlansPage.tsx'
import type { ExerciseData } from '../src/exercise/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData } from './exercise-fixtures.ts'
import { usePageData } from './exercise-page-data.ts'

const from = sampleData()
const REPLY = JSON.stringify({ name: 'Easy week', items: [{ day: 'tue', exercise: 'squat', sets: 2, target: { reps: 8 } }] })
function Page({ onData, ...rest }: { onData?: (d: ExerciseData) => void } & Partial<PlansPageProps>) {
  const { data, actions } = usePageData(from, onData)
  return <PlansPage data={data} planId={null} actions={actions} geminiKey="" fetchFn={geminiReply('')} onMade={() => undefined} onDeleted={() => undefined} {...rest} />
}

describe('PlansPage', () => {
  it('missing', () => {
    render(<Page planId="gone" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Plan not found' })).toBeTruthy()
    expect(screen.getByText('This plan no longer exists.')).toBeTruthy()
  })
  it('add', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page onData={onData} onMade={onMade} />)
    expect(screen.getByText(/^To draft a plan with Gemini, add your own Gemini key in Settings\./)).toBeTruthy()
    await userEvent.type(screen.getByLabelText('New plan'), 'Mornings')
    await userEvent.click(screen.getByRole('button', { name: 'Make plan' }))
    const made = onData.mock.lastCall?.[0].plans.at(-1)
    expect(made?.name).toBe('Mornings')
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
  })
  it('draft', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page onData={onData} onMade={onMade} geminiKey="k" fetchFn={geminiReply(REPLY)} />)
    await userEvent.type(screen.getByLabelText('What would you like?'), 'Short sessions')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Save as a new plan' }))
    const made = onData.mock.lastCall?.[0].plans.at(-1)
    expect(made?.name).toBe('Easy week')
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
  })
  it('adjust', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    const asked: string[] = []
    render(<Page planId="plan1" onData={onData} onMade={onMade} geminiKey="k" fetchFn={geminiReply(REPLY, asked)} />)
    await userEvent.click(screen.getByText('Change this plan with Gemini'))
    await userEvent.type(screen.getByLabelText('What would you like?'), 'Fewer days')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Use these changes' }))
    expect(onData.mock.lastCall?.[0].plans.find((p) => p.id === 'plan1')).toMatchObject({ name: 'Gentle start', items: [{ day: 'tue', exerciseId: 'squat' }] })
    expect(asked[0]).toContain('The plan to change:')
    expect(onMade).not.toHaveBeenCalled()
  })
  it('copy-delete', async () => {
    const onMade = vi.fn()
    const onDeleted = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page planId="plan1" onData={onData} onMade={onMade} onDeleted={onDeleted} />)
    await userEvent.click(screen.getByText('Plan options'))
    await userEvent.click(screen.getByRole('button', { name: 'Copy this plan' }))
    expect(onMade).toHaveBeenCalledExactlyOnceWith(onData.mock.lastCall?.[0].plans.at(-1)?.id)
    await userEvent.click(screen.getByRole('button', { name: 'Delete plan' }))
    expect(onDeleted).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete this plan' }))
    expect(onDeleted).toHaveBeenCalledTimes(1)
    expect(onData.mock.lastCall?.[0].plans.find((p) => p.id === 'plan1')?.deleted).toBe(true)
  })
})
