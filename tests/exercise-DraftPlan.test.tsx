// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DRAFT_CAUTION, DRAFT_NO_KEY, DraftPlan, WRITE_FIRST, type DraftPlanProps } from '../src/exercise/DraftPlan.tsx'
import type { PlanDraft } from '../src/exercise/draft.ts'
import type { ItemInput } from '../src/exercise/planItems.ts'

const DRAFT: PlanDraft = { name: 'Easy week', skipped: 0, items: [
  { day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 8 } },
  { day: 'thu', exerciseId: 'plank', sets: 1, target: {} },
] }
const props = (extra: Partial<DraftPlanProps> = {}): DraftPlanProps => ({
  draft: vi.fn(async (): Promise<PlanDraft> => DRAFT), adjusting: false, describe: (i: ItemInput): string => i.exerciseId + ' x' + String(i.sets),
  onSave: vi.fn((): boolean => true), ...extra,
})
const ask = async (text: string): Promise<void> => {
  await userEvent.type(screen.getByLabelText('What would you like?'), text)
  await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
}

describe('DraftPlan', () => {
  it('details', () => {
    const { container, rerender } = render(<DraftPlan {...props()} />)
    expect(container.querySelector('details.draft-plan > summary')?.textContent).toBe('Draft a plan with Gemini')
    expect(container.querySelector('details.draft-plan > summary + p.hint')?.textContent).toBe(DRAFT_CAUTION)
    expect(DRAFT_CAUTION).toBe('Gemini can make mistakes, and this app gives no medical advice. Check with your doctor before starting a new exercise routine.')
    rerender(<DraftPlan {...props({ adjusting: true })} />)
    expect(container.querySelector('summary')?.textContent).toBe('Change this plan with Gemini')
  })
  it('box', () => {
    const { container } = render(<DraftPlan {...props()} />)
    const box = screen.getByLabelText('What would you like?')
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('draft-text')
    expect(container.querySelector('div.field > #draft-text')).toBeTruthy()
  })
  it('no-key', () => {
    render(<DraftPlan {...props({ draft: null })} />)
    expect(screen.getByText(DRAFT_NO_KEY).tagName).toBe('P')
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('ask', async () => {
    let finish: (v: PlanDraft) => void = () => undefined
    const draft = vi.fn((): Promise<PlanDraft> => new Promise<PlanDraft>((resolve) => { finish = resolve }))
    render(<DraftPlan {...props({ draft })} />)
    const button = screen.getByRole('button', { name: 'Ask Gemini' })
    expect(button.className).toBe('secondary')
    await userEvent.click(button)
    expect(screen.getByRole('status').textContent).toBe(WRITE_FIRST)
    expect(draft).not.toHaveBeenCalled()
    await ask('Three short sessions')
    expect(draft).toHaveBeenCalledWith('Three short sessions')
    expect(screen.getByRole('button', { name: 'Asking…' }).hasAttribute('disabled')).toBe(true)
    finish(DRAFT)
    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Easy week' })).toBeTruthy())
    expect(screen.getByRole('button', { name: 'Ask Gemini' }).hasAttribute('disabled')).toBe(false)
  })
  it('status', async () => {
    render(<DraftPlan {...props({ draft: () => Promise.reject(new Error('Could not reach Gemini.')) })} />)
    await ask('More walking')
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Could not reach Gemini.'))
    expect(screen.getByRole('status').previousElementSibling?.tagName).toBe('BUTTON')
    await userEvent.type(screen.getByLabelText('What would you like?'), '!')
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('result', async () => {
    const { container, unmount } = render(<DraftPlan {...props()} />)
    await ask('Easy please')
    await waitFor(() => expect(container.querySelector('div.draft-result')).toBeTruthy())
    expect(Array.from(container.querySelectorAll('ul.draft-items > li')).map((li) => li.textContent)).toEqual(['Monday: squat x2', 'Thursday: plank x1'])
    expect(container.querySelector('.draft-result p.hint')).toBeNull()
    expect(screen.getByText('Nothing is saved until you press the button below.').tagName).toBe('P')
    const buttons = Array.from(container.querySelectorAll('.draft-result .choices > button'))
    expect(buttons.map((b) => [b.textContent, b.getAttribute('type'), b.className])).toEqual([['Save as a new plan', 'button', ''], ['Discard', 'button', 'secondary']])
    await userEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(container.querySelector('div.draft-result')).toBeNull()
    unmount()
    const r = render(<DraftPlan {...props({ adjusting: true, draft: async (): Promise<PlanDraft> => ({ ...DRAFT, skipped: 2 }) })} />)
    await ask('Swap the plank')
    await waitFor(() => expect(r.container.querySelector('.draft-result p.hint')?.textContent).toBe('2 suggestions were left out because they did not fit your exercises.'))
    expect(screen.getByRole('button', { name: 'Use these changes' })).toBeTruthy()
    r.unmount()
    const one = render(<DraftPlan {...props({ draft: async (): Promise<PlanDraft> => ({ ...DRAFT, skipped: 1 }) })} />)
    await ask('x')
    await waitFor(() => expect(one.container.querySelector('.draft-result p.hint')?.textContent).toBe('1 suggestion was left out because it did not fit your exercises.'))
  })
  it('save', async () => {
    const onSave = vi.fn((): boolean => false)
    const { container, unmount } = render(<DraftPlan {...props({ onSave })} />)
    await ask('Easy')
    await userEvent.click(await screen.findByRole('button', { name: 'Save as a new plan' }))
    expect(onSave).toHaveBeenCalledWith(DRAFT)
    expect(container.querySelector('div.draft-result')).toBeTruthy()
    unmount()
    const ok = render(<DraftPlan {...props({ adjusting: true })} />)
    await ask('Easy')
    await userEvent.click(await screen.findByRole('button', { name: 'Use these changes' }))
    expect(ok.container.querySelector('div.draft-result')).toBeNull()
    expect(screen.getByRole('status').textContent).toBe('Plan changed.')
    ok.unmount()
    render(<DraftPlan {...props()} />)
    await ask('Easy')
    await userEvent.click(await screen.findByRole('button', { name: 'Save as a new plan' }))
    expect(screen.getByRole('status').textContent).toBe('Plan saved.')
  })
})
