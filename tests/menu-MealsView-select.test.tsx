// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealsView, type MealsViewProps } from '../src/menu/MealsView.tsx'
import type { Meal } from '../src/menu/types.ts'
import { sampleMeals } from './menu-fixtures.ts'

const withFish = (): Meal[] => sampleMeals().map((m) => (m.id === 'fish' ? { ...m, inactive: true } : m))
const props = (extra: Partial<MealsViewProps> = {}): MealsViewProps => ({
  meals: withFish(), onAdd: vi.fn(() => true), suggest: null, onAddSuggested: vi.fn(() => true),
  onDeleteMeals: vi.fn(() => true), onSetActive: vi.fn(() => true), ...extra,
})
const names = (container: HTMLElement): (string | null)[] =>
  Array.from(container.querySelectorAll('ul.meal-list .name')).map((n) => n.textContent)

describe('MealsView: active, inactive and ticking', () => {
  it('show', async () => {
    const { container, rerender } = render(<MealsView {...props()} />)
    const show = screen.getByLabelText('Show') as HTMLSelectElement
    expect(show.id).toBe('meal-show')
    expect(show.closest('div')?.className).toBe('field')
    expect(Array.from(show.options).map((o) => [o.value, o.textContent])).toEqual([
      ['active', 'Active meals'], ['inactive', 'Inactive meals'], ['all', 'All meals'],
    ])
    expect(show.value).toBe('active')
    expect(names(container)).toEqual(['Spaghetti bolognese', 'Chicken stir-fry', 'Chicken salad', 'Homemade pizza'])
    await userEvent.selectOptions(show, 'inactive')
    expect(names(container)).toEqual(['Fish and chips'])
    await userEvent.selectOptions(show, 'all')
    expect(names(container)).toHaveLength(5)
    expect(container.querySelector('form.add-meal + details.draft-plan + div.field #meal-show')).toBeTruthy()
    rerender(<MealsView {...props({ meals: sampleMeals() })} />)
    expect(screen.queryByLabelText('Show'), 'no inactive meal: no Show box').toBeNull()
    expect(names(container)).toHaveLength(5)
  })
  it('inactive-mark', async () => {
    const { container } = render(<MealsView {...props()} />)
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'all')
    const marks = container.querySelectorAll('ul.meal-list .hint')
    expect(marks).toHaveLength(1)
    expect(marks[0].textContent).toBe('Inactive')
    expect(marks[0].closest('a')?.getAttribute('href')).toBe('#/menu/meal/fish')
    expect(container.querySelector('.meal-list a .name + .hint + .count')).toBeTruthy()
  })
  it('show-empty', () => {
    const { container } = render(<MealsView {...props({ meals: sampleMeals().map((m) => ({ ...m, inactive: true })) })} />)
    expect(screen.getByText('No meals here. Change what the list shows above.').className).toBe('empty')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('select', async () => {
    const p = props()
    const { container, rerender } = render(<MealsView {...p} />)
    const start = screen.getByRole('button', { name: 'Select meals' })
    expect(start.className).toBe('secondary')
    expect(start.closest('div')?.className).toBe('choices')
    await userEvent.click(start)
    expect(screen.queryByRole('button', { name: 'Select meals' })).toBeNull()
    expect(container.querySelector('ul.meal-list')).toBeNull()
    expect(container.querySelectorAll('ul.pick-list > li')).toHaveLength(4)
    await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete 4 meals' }))
    expect(p.onDeleteMeals).toHaveBeenCalledWith(['spag', 'stirfry', 'salad', 'pizza'])
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(container.querySelector('ul.meal-list')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Select meals' })).toBeTruthy()
    rerender(<MealsView {...props({ onDeleteMeals: undefined })} />)
    expect(screen.queryByRole('button', { name: 'Select meals' }), 'no handlers: no ticking').toBeNull()
  })
  it('select: the Show box still filters the tick boxes', async () => {
    const p = props()
    const { container } = render(<MealsView {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Select meals' }))
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'inactive')
    expect(Array.from(container.querySelectorAll('ul.pick-list label')).map((l) => l.textContent)).toEqual(['Fish and chips Inactive'])
    await userEvent.click(screen.getByRole('checkbox', { name: /^Fish and chips/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Make active' }))
    expect(p.onSetActive).toHaveBeenCalledWith(['fish'], true)
  })
})
