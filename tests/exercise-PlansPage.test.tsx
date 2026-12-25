// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlansPage, type PlansPageProps } from '../src/exercise/PlansPage.tsx'
import type { ExerciseData } from '../src/exercise/types.ts'
import { geminiReply } from './gemini-reply.ts'
import { sampleData, samplePlan, walkingPlan } from './exercise-fixtures.ts'
import { usePageData } from './exercise-page-data.ts'

const from = sampleData()
const REPLY = JSON.stringify({ name: 'Easy week', items: [{ day: 'tue', exercise: 'squat', sets: 2, target: { reps: 8 } }] })
const UPDATE = JSON.stringify({ plans: [{ id: 'plan1', name: 'Gentle start', items: [{ day: 'tue', exerciseId: 'squat', sets: 2, target: { reps: 8 } }] }] })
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
  it('update', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    const asked: string[] = []
    render(<Page planId="plan1" onData={onData} onMade={onMade} geminiKey="k" fetchFn={geminiReply(UPDATE, asked)} />)
    await userEvent.click(screen.getByText('Update with an AI'))
    await userEvent.click(screen.getByRole('button', { name: 'Recovery week' }))
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Import all' }))
    expect(asked).toHaveLength(1)
    expect(asked[0]).toContain('--- The plan to change ---')
    expect(asked[0]).toContain('about 30%')
    const plans = onData.mock.lastCall?.[0].plans ?? []
    const made = plans.at(-1)
    expect(made).toMatchObject({ name: 'Gentle start (version 2)', active: true, items: [{ day: 'tue', exerciseId: 'squat', sets: 2, target: { reps: 8 } }] })
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
    expect(plans.find((p) => p.id === 'plan1')).toMatchObject({ name: 'Gentle start', active: false, items: samplePlan().items })
  })
  it('version', async () => {
    const onMade = vi.fn()
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page planId="plan2" onData={onData} onMade={onMade} />)
    await userEvent.click(screen.getByText('Update with an AI'))
    expect(screen.queryByRole('button', { name: 'Send to Gemini' })).toBeNull()
    await userEvent.click(screen.getByLabelText("The AI's answer"))
    await userEvent.paste(JSON.stringify({ items: [{ day: 'tue', exercise: 'walk', sets: 1, target: { kilometres: 3 } }] }))
    await userEvent.click(screen.getByRole('button', { name: 'Read the answer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Import all' }))
    const plans = onData.mock.lastCall?.[0].plans ?? []
    const made = plans.at(-1)
    expect(made).toMatchObject({ name: 'Walking (version 2)', active: false, items: [{ day: 'tue', exerciseId: 'walk', sets: 1, target: { kilometres: 3 } }] })
    expect(plans.find((p) => p.id === 'plan2')).toMatchObject({ name: 'Walking', active: false, items: walkingPlan().items })
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made?.id)
  })
  it('e2e-safe', () => {
    const list = render(<Page geminiKey="k" />)
    expect(screen.queryByText('Update with an AI')).toBeNull()
    list.unmount()
    const { container } = render(<Page planId="plan1" geminiKey="k" />)
    expect(container.querySelectorAll('details.draft-plan')).toHaveLength(1)
    expect(screen.getAllByLabelText('Day')).toHaveLength(1)
    expect(screen.getAllByLabelText('Exercise')).toHaveLength(1)
    expect(screen.getAllByLabelText('Use this plan on the Today page')).toHaveLength(1)
    expect(screen.getAllByRole('button', { name: 'Ask Gemini' })).toHaveLength(1)
    const box = container.querySelector('details.plan-update')
    expect(box instanceof HTMLDetailsElement && !box.open).toBe(true)
  })
})
