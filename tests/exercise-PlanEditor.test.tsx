// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlanEditor, type PlanEditorProps } from '../src/exercise/PlanEditor.tsx'
import { liveExercises, measuresOf, planDays } from '../src/exercise/views.ts'
import type { Measure } from '../src/exercise/types.ts'
import { sampleData, samplePlan } from './exercise-fixtures.ts'

const d = sampleData()
const props = (extra: Partial<PlanEditorProps> = {}): PlanEditorProps => ({
  plan: samplePlan(), days: planDays(d, samplePlan()), exercises: liveExercises(d), measuresFor: (id: string): Measure[] => measuresOf(d, id),
  onActive: vi.fn(), onAdd: vi.fn((): boolean => true), onRemove: vi.fn(), ...extra,
})

describe('PlanEditor', () => {
  it('heading', () => {
    const { container } = render(<PlanEditor {...props()} />)
    expect(container.querySelector('section.plan-page')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByRole('heading', { level: 1, name: 'Gentle start' }).id).toBe('view-title')
  })
  it('in-use', async () => {
    const onActive = vi.fn()
    const { container, rerender } = render(<PlanEditor {...props({ onActive })} />)
    const box = screen.getByLabelText('Use this plan on the Today page') as HTMLInputElement
    expect(box.id).toBe('plan-active')
    expect(box.checked).toBe(true)
    expect(container.querySelector('div.check > #plan-active')).toBeTruthy()
    await userEvent.click(box)
    expect(onActive).toHaveBeenCalledWith(false)
    rerender(<PlanEditor {...props({ onActive, plan: samplePlan({ active: false }) })} />)
    await userEvent.click(screen.getByLabelText('Use this plan on the Today page'))
    expect(onActive).toHaveBeenLastCalledWith(true)
  })
  it('empty', () => {
    const { container } = render(<PlanEditor {...props({ days: [] })} />)
    expect(screen.getByText('No exercises yet. Add the first one below.').className).toBe('empty')
    expect(container.querySelector('ol')).toBeNull()
  })
  it('week', async () => {
    const onRemove = vi.fn()
    const { container } = render(<PlanEditor {...props({ onRemove })} />)
    const days = Array.from(container.querySelectorAll('ol.plan-week > li.plan-weekday'))
    expect(days.map((li) => li.querySelector('h2')?.textContent)).toEqual(['Monday', 'Wednesday', 'Friday'])
    const monday = Array.from(days[0].querySelectorAll('ul.plan-items > li'))
    expect(monday.map((li) => li.querySelector('.name')?.textContent)).toEqual(['Chair squat', 'Plank on the knees'])
    expect(monday.map((li) => li.querySelector('.target')?.textContent)).toEqual(['2 sets of 10 reps', '2 sets of 20 s'])
    const remove = screen.getByRole('button', { name: 'Remove Chair squat from Friday' })
    expect(remove.textContent).toBe('Remove')
    expect(remove.className).toBe('secondary')
    expect(remove.getAttribute('type')).toBe('button')
    await userEvent.click(remove)
    expect(onRemove).toHaveBeenCalledWith('i4')
  })
  it('add', async () => {
    const onAdd = vi.fn((): boolean => true)
    const { container } = render(<PlanEditor {...props({ onAdd })} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Add an exercise' }).nextElementSibling).toBe(container.querySelector('form.item-form'))
    await userEvent.type(screen.getByLabelText('Target kilometres'), '2')
    await userEvent.click(screen.getByRole('button', { name: 'Add to plan' }))
    expect(onAdd).toHaveBeenCalledWith({ day: 'mon', exerciseId: 'walk', sets: 2, target: { kilometres: 2 } })
  })
  it('children', () => {
    const { container } = render(<PlanEditor {...props()}><p id="extra">Extra</p></PlanEditor>)
    expect(container.querySelector('section.plan-page > :last-child')?.id).toBe('extra')
    expect(container.querySelector('form.item-form + #extra')).toBeTruthy()
  })
})
