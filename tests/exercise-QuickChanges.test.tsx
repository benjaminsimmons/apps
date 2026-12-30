// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlansPage } from '../src/exercise/PlansPage.tsx'
import type { ExerciseData } from '../src/exercise/types.ts'
import { sampleData } from './exercise-fixtures.ts'
import { usePageData } from './exercise-page-data.ts'
import { geminiReply } from './gemini-reply.ts'

const SAMPLE = sampleData()
function Page({ from = SAMPLE, planId = 'plan1', onData, onMade = () => undefined }: { from?: ExerciseData; planId?: string; onData?: (d: ExerciseData) => void; onMade?: (id: string) => void }) {
  const { data, actions } = usePageData(from, onData)
  return <PlansPage data={data} planId={planId} actions={actions} geminiKey="" fetchFn={geminiReply('')} onMade={onMade} onDeleted={() => undefined} />
}
const kind = (name: string) => userEvent.selectOptions(screen.getByLabelText('What to change'), name)
const button = (name: string) => screen.queryByRole('button', { name, hidden: true })
const preview = () => screen.queryByRole('list', { name: 'What would change', hidden: true })
const plan = (onData: ReturnType<typeof vi.fn<(d: ExerciseData) => void>>) => onData.mock.lastCall![0].plans.find((p) => p.id === 'plan1')!

describe('QuickChanges', () => {
  it('shows each changed day first, changes the plan, and Undo puts it back', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page onData={onData} />)
    const days = within(preview()!).getAllByRole('heading', { hidden: true }).map((h) => h.textContent)
    expect(days, 'Friday has no target to raise').toEqual(['Monday', 'Wednesday'])
    expect(preview()!.textContent).toContain('New: Chair squat')
    const saves = onData.mock.calls.length
    await userEvent.click(button('Change this plan')!)
    expect(onData.mock.calls.length).toBeGreaterThan(saves)
    expect(plan(onData).items.map((i) => i.target)).toEqual([{ reps: 11 }, { seconds: 20 }, { reps: 9 }, {}])
    expect(screen.getByText('Plan changed.')).toBeTruthy()
    await userEvent.click(button('Undo')!)
    expect(plan(onData).items.map((i) => i.target)).toEqual([{ reps: 10 }, { seconds: 20 }, { reps: 8 }, {}])
    expect(button('Undo')).toBeNull()
  })
  it('Undo goes once the plan is changed another way, so it cannot wipe that change', async () => {
    render(<Page />)
    await userEvent.click(button('Change this plan')!)
    expect(button('Undo')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Remove Wall push-up from Wednesday' }))
    expect(button('Undo')).toBeNull()
  })
  it('a percentage too small to change anything says so', async () => {
    render(<Page />)
    await userEvent.clear(screen.getByLabelText('By how much (%)'))
    await userEvent.type(screen.getByLabelText('By how much (%)'), '1')
    expect(screen.getByText('Rounding leaves every target as it is. Try a bigger percentage.')).toBeTruthy()
  })
  it('a percentage that is not a number offers nothing', async () => {
    render(<Page />)
    await userEvent.clear(screen.getByLabelText('By how much (%)'))
    await userEvent.type(screen.getByLabelText('By how much (%)'), 'lots')
    expect(screen.getByText('Type a number from 1 to 100.')).toBeTruthy()
    expect([button('Change this plan'), button('Save as a new plan')]).toEqual([null, null])
  })
  it('swaps only once an exercise is chosen, and moves a day', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    render(<Page onData={onData} />)
    await kind('Swap one exercise for another')
    expect(button('Change this plan')).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('Take out'), 'Wall push-up')
    await userEvent.selectOptions(screen.getByLabelText('Put in'), 'Brisk walk')
    await userEvent.click(button('Change this plan')!)
    expect(plan(onData).items[2]).toMatchObject({ day: 'wed', exerciseId: 'walk', target: {} })
    await kind('Move a day to another day')
    await userEvent.selectOptions(screen.getByLabelText('From'), 'Friday')
    await userEvent.selectOptions(screen.getByLabelText('To'), 'Sunday')
    await userEvent.click(button('Change this plan')!)
    expect(plan(onData).items.map((i) => i.day)).toEqual(['mon', 'mon', 'wed', 'sun'])
  })
  it('the same plan is saved as the next version, which takes its place on Today', async () => {
    const onData = vi.fn<(d: ExerciseData) => void>()
    const onMade = vi.fn()
    render(<Page onData={onData} onMade={onMade} />)
    await kind('Keep it the same, as a new plan for next week')
    expect(button('Change this plan')).toBeNull()
    await userEvent.click(button('Save as a new plan')!)
    const made = onData.mock.lastCall![0].plans.at(-1)!
    expect(made).toMatchObject({ name: 'Gentle start (version 2)', active: true })
    expect(made.items).toHaveLength(4)
    expect(plan(onData).active).toBe(false)
    expect(onMade).toHaveBeenCalledExactlyOnceWith(made.id)
  })
  it('an empty plan asks for an exercise first', () => {
    const from = sampleData()
    from.plans = from.plans.map((p) => (p.id === 'plan1' ? { ...p, items: [] } : p))
    render(<Page from={from} />)
    expect(screen.getByText('Add an exercise to the plan first.')).toBeTruthy()
  })
})
