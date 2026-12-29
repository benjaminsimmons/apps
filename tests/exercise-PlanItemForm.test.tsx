// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlanItemForm, type PlanItemFormProps } from '../src/exercise/PlanItemForm.tsx'
import { liveExercises, measuresOf } from '../src/exercise/views.ts'
import type { Measure } from '../src/exercise/types.ts'
import { sampleData } from './exercise-fixtures.ts'

const d = sampleData()
const props = (extra: Partial<PlanItemFormProps> = {}): PlanItemFormProps => ({
  exercises: liveExercises(d), measuresFor: (id: string): Measure[] => measuresOf(d, id), onSave: vi.fn((): boolean => true), ...extra,
})
const box = (label: string): HTMLInputElement => screen.getByLabelText(label) as HTMLInputElement

describe('PlanItemForm', () => {
  it('no-exercises', () => {
    const { container } = render(<PlanItemForm {...props({ exercises: [] })} />)
    const link = screen.getByRole('link', { name: 'Exercises' })
    expect(link.getAttribute('href')).toBe('#/exercise/library')
    expect(link.parentElement?.className).toBe('empty')
    expect(link.parentElement?.textContent).toBe('Add exercises under Exercises first.')
    expect(container.querySelector('form')).toBeNull()
  })
  it('form', () => {
    const { container } = render(<PlanItemForm {...props()} />)
    const form = container.querySelector('form.item-form')
    expect(form?.querySelectorAll(':scope > div.field')).toHaveLength(5)
    const button = screen.getByRole('button', { name: 'Add to plan' })
    expect(button.getAttribute('type')).toBe('submit')
    expect(form?.lastElementChild).toBe(button)
    expect(container.querySelector('[required]')).toBeNull()
  })
  it('fields', () => {
    render(<PlanItemForm {...props()} />)
    const day = screen.getByLabelText('Day') as HTMLSelectElement
    expect(day.id).toBe('item-day')
    expect(day.value).toBe('mon')
    expect(Array.from(day.options).map((o) => o.textContent)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
    const ex = screen.getByLabelText('Exercise') as HTMLSelectElement
    expect(Array.from(ex.options).map((o) => o.value)).toEqual(['walk', 'squat', 'curl', 'plank', 'pushup'])
    expect(ex.value).toBe('walk')
    expect(box('Sets').value).toBe('2')
    expect(box('Sets').getAttribute('inputmode')).toBe('numeric')
    expect(box('Target kilometres').id).toBe('item-target-kilometres')
    expect(box('Target seconds').value).toBe('')
  })
  it('switch', async () => {
    render(<PlanItemForm {...props()} />)
    await userEvent.type(box('Target kilometres'), '3')
    await userEvent.selectOptions(screen.getByLabelText('Exercise'), 'curl')
    expect(screen.queryByLabelText('Target kilometres')).toBeNull()
    expect(box('Target reps').value).toBe('')
    expect(box('Target kilograms').value).toBe('')
    await userEvent.selectOptions(screen.getByLabelText('Exercise'), 'walk')
    expect(box('Target kilometres').value).toBe('')
  })
  it('save', async () => {
    const onSave = vi.fn((): boolean => true)
    render(<PlanItemForm {...props({ onSave })} />)
    await userEvent.selectOptions(screen.getByLabelText('Exercise'), 'squat')
    await userEvent.type(box('Target reps'), ' 10 ')
    await userEvent.click(screen.getByRole('button', { name: 'Add to plan' }))
    expect(onSave).toHaveBeenLastCalledWith({ day: 'mon', exerciseId: 'squat', sets: 2, target: { reps: 10 } })
    await userEvent.selectOptions(screen.getByLabelText('Day'), 'thu')
    await userEvent.selectOptions(screen.getByLabelText('Exercise'), 'walk')
    await userEvent.clear(box('Sets'))
    await userEvent.type(box('Sets'), '1')
    await userEvent.type(box('Target kilometres'), '2,5')
    await userEvent.click(screen.getByRole('button', { name: 'Add to plan' }))
    expect(onSave).toHaveBeenLastCalledWith({ day: 'thu', exerciseId: 'walk', sets: 1, target: { kilometres: 2.5 } })
  })
  it('keep', async () => {
    const { unmount } = render(<PlanItemForm {...props()} />)
    await userEvent.selectOptions(screen.getByLabelText('Day'), 'wed')
    await userEvent.type(box('Target kilometres'), '3')
    await userEvent.click(screen.getByRole('button', { name: 'Add to plan' }))
    expect(box('Target kilometres').value).toBe('')
    expect((screen.getByLabelText('Day') as HTMLSelectElement).value).toBe('wed')
    expect(box('Sets').value).toBe('2')
    unmount()
    render(<PlanItemForm {...props({ onSave: vi.fn((): boolean => false) })} />)
    await userEvent.type(box('Target kilometres'), '3')
    await userEvent.click(screen.getByRole('button', { name: 'Add to plan' }))
    expect(box('Target kilometres').value).toBe('3')
  })
  it('seconds-hint', async () => {
    const { container } = render(<PlanItemForm {...props()} />)
    const shown = async (name: string) => {
      await userEvent.selectOptions(screen.getByLabelText('Exercise'), name)
      return container.querySelector('.hint')?.textContent
    }
    expect(await shown('Plank on the knees')).toBe('For minutes, type the seconds: 10 minutes is 600.')
    expect(await shown('Chair squat')).toBeUndefined()
  })
})
