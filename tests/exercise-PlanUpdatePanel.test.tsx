// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlanUpdatePanel, type PlanUpdatePanelProps } from '../src/exercise/PlanUpdatePanel.tsx'
import { UPDATE_NOTHING, updatePrompt } from '../src/exercise/planUpdate.ts'
import { PLAN_EMPTY } from '../src/exercise/planItems.ts'
import type { PlanDraft } from '../src/exercise/draft.ts'
import { sampleData, samplePlan } from './exercise-fixtures.ts'

const URL = 'https://example.test/apps/schemas/exercise.schema.json'
const TODAY = '2027-01-04'
const ANSWER = JSON.stringify({ plans: [{ id: 'plan1', name: 'Gentle start', active: true, items: [
  { id: 'a', day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } },
  { id: 'b', day: 'mon', exerciseId: 'plank', sets: 2, target: { seconds: 20 } },
  { id: 'c', day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 8 } },
  { id: 'd', day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } },
  { id: 'e', day: 'sun', exerciseId: 'rowing', sets: 2, target: { reps: 5 } },
] }] })
const props = (extra: Partial<PlanUpdatePanelProps> = {}): PlanUpdatePanelProps => ({
  data: sampleData(), plan: samplePlan(), schemaUrl: URL, today: TODAY, askGemini: null, onSave: () => true, ...extra,
})
const open = () => userEvent.click(screen.getByText('Update with an AI'))
const paste = async (text: string) => {
  await userEvent.click(screen.getByLabelText("The AI's answer"))
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: 'Read the answer' }))
}

describe('PlanUpdatePanel', () => {
  it('closed-box', () => {
    const { container } = render(<PlanUpdatePanel {...props({ askGemini: () => Promise.resolve('') })} />)
    const box = container.querySelector('details.plan-update')
    expect(box instanceof HTMLDetailsElement && !box.open && box.classList.contains('list-tools')).toBe(true)
    expect(box?.querySelector('summary')?.textContent).toBe('Update with an AI')
    expect(container.querySelector('.draft-plan')).toBeNull()
    expect(Array.from(container.querySelectorAll('[id]')).map((e) => e.id)).toEqual(['plan-update-request', 'plan-update-answer'])
    for (const label of ['Day', 'Exercise', 'What would you like?', 'New plan', 'Use this plan on the Today page']) expect(screen.queryByLabelText(label)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ask Gemini' })).toBeNull()
  })

  it('ask: the prompt carries the plan', async () => {
    render(<PlanUpdatePanel {...props()} />)
    await open()
    await userEvent.type(screen.getByLabelText('What should change?'), 'Easier')
    expect(screen.getByText((_, el) => el?.tagName === 'PRE').textContent).toBe(updatePrompt(sampleData(), samplePlan(), 'Easier', URL, TODAY))
  })

  it('ask: an answer with no plan', async () => {
    render(<PlanUpdatePanel {...props()} />)
    await open()
    await paste('Sorry, I cannot help with that.')
    expect(screen.getByRole('alert').textContent).toBe(UPDATE_NOTHING)
    expect(screen.getByLabelText('What should change?')).toBeTruthy()
  })

  it('day-by-day-review', async () => {
    render(<PlanUpdatePanel {...props()} />)
    await open()
    await paste(ANSWER)
    expect(screen.getByRole('heading', { level: 2, name: 'Review before importing' })).toBeTruthy()
    expect(screen.getByText('From the answer you pasted. Tick what you want to keep. Nothing is saved until you import.')).toBeTruthy()
    expect(screen.getAllByRole('checkbox').map((c) => c.closest('label')?.textContent)).toEqual(['Wednesday (changes yours)', 'Friday (removes yours)', 'Saturday (new)'])
    expect(screen.getByText('1 item is the same as yours and is left out.')).toBeTruthy()
    expect(screen.getByText('Now: Wall push-up: 2 sets of 8 reps')).toBeTruthy()
    expect(screen.getByText('New: Wall push-up: 1 set of 8 reps')).toBeTruthy()
    expect(screen.getByText('1 suggestion was left out because it did not fit your exercises.').className).toBe('hint')
    expect(screen.queryByLabelText('What should change?')).toBeNull()
  })

  it('version-preservation', async () => {
    const onSave = vi.fn<(draft: PlanDraft) => boolean>(() => true)
    const plan = samplePlan()
    render(<PlanUpdatePanel {...props({ plan, onSave })} />)
    await open()
    await paste(ANSWER)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Friday (removes yours)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Import ticked' }))
    expect(onSave).toHaveBeenCalledExactlyOnceWith({
      name: 'Gentle start (version 2)',
      items: [
        { day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } },
        { day: 'mon', exerciseId: 'plank', sets: 2, target: { seconds: 20 } },
        { day: 'wed', exerciseId: 'pushup', sets: 1, target: { reps: 8 } },
        { day: 'fri', exerciseId: 'squat', sets: 3, target: {} },
        { day: 'sat', exerciseId: 'walk', sets: 1, target: { kilometres: 2 } },
      ],
      skipped: 0,
    })
    expect(plan).toEqual(samplePlan())
    expect(screen.getByLabelText('What should change?')).toBeTruthy()
  })

  it('version-preservation: nothing left to save', async () => {
    const onSave = vi.fn<(draft: PlanDraft) => boolean>(() => true)
    render(<PlanUpdatePanel {...props({ onSave })} />)
    await open()
    await paste(JSON.stringify({ items: [{ day: 'sat', exercise: 'walk', sets: 1, target: { kilometres: 2 } }] }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Saturday (new)' }))
    await userEvent.click(screen.getByRole('button', { name: 'Import ticked' }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByRole('alert').textContent).toBe(PLAN_EMPTY)
  })

  it('ask: Gemini answers', async () => {
    const askGemini = vi.fn(() => Promise.resolve(ANSWER))
    render(<PlanUpdatePanel {...props({ askGemini })} />)
    await open()
    await userEvent.type(screen.getByLabelText('What should change?'), 'Easier')
    await userEvent.click(screen.getByRole('button', { name: 'Send to Gemini' }))
    expect(await screen.findByText("From Gemini's answer. Tick what you want to keep. Nothing is saved until you import.")).toBeTruthy()
    expect(askGemini).toHaveBeenCalledWith(updatePrompt(sampleData(), samplePlan(), 'Easier', URL, TODAY))
  })

  it('cancel', async () => {
    render(<PlanUpdatePanel {...props()} />)
    await open()
    await paste(ANSWER)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByLabelText('What should change?')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Review before importing' })).toBeNull()
  })
})
