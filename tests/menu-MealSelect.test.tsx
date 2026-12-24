// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MealSelect, type MealSelectProps } from '../src/menu/MealSelect.tsx'
import type { Meal } from '../src/menu/types.ts'
import { sampleMeals } from './menu-fixtures.ts'

const meals = (): Meal[] => sampleMeals().map((m) => (m.id === 'fish' ? { ...m, inactive: true } : m))
const props = (extra: Partial<MealSelectProps> = {}): MealSelectProps => ({
  meals: meals(), onDelete: vi.fn(() => true), onSetActive: vi.fn(() => true), onDone: vi.fn(), ...extra,
})
const box = (name: RegExp): HTMLInputElement => screen.getByRole('checkbox', { name }) as HTMLInputElement
const count = (container: HTMLElement): string => container.querySelector('.picked-count')?.textContent ?? ''

describe('MealSelect', () => {
  it('controls', async () => {
    const p = props()
    const { container } = render(<MealSelect {...p} />)
    const first = container.querySelector('.choices')
    expect(Array.from(first?.querySelectorAll('button') ?? []).map((b) => [b.textContent, b.className, b.getAttribute('type')])).toEqual([
      ['Select all', 'secondary', 'button'], ['Select none', 'secondary', 'button'], ['Done', '', 'button'],
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Select all' }))
    expect(screen.getAllByRole('checkbox').every((b) => (b as HTMLInputElement).checked)).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Select none' }))
    expect(screen.getAllByRole('checkbox').some((b) => (b as HTMLInputElement).checked)).toBe(false)
    await userEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(p.onDone).toHaveBeenCalledOnce()
  })
  it('count', async () => {
    const { container } = render(<MealSelect {...props()} />)
    expect(count(container)).toBe('0 of 5 ticked')
    await userEvent.click(box(/^Spaghetti bolognese/))
    await userEvent.click(box(/^Fish and chips/))
    expect(count(container)).toBe('2 of 5 ticked')
  })
  it('list', async () => {
    const { container } = render(<MealSelect {...props()} />)
    const items = Array.from(container.querySelectorAll('ul.pick-list > li'))
    expect(items).toHaveLength(5)
    expect(items.map((li) => li.querySelector('input[type="checkbox"]')?.id)).toEqual(['select-spag', 'select-stirfry', 'select-salad', 'select-fish', 'select-pizza'])
    expect(items.map((li) => li.querySelector('label')?.getAttribute('for'))).toEqual(['select-spag', 'select-stirfry', 'select-salad', 'select-fish', 'select-pizza'])
    expect(items[3].querySelector('label')?.textContent).toBe('Fish and chips Inactive')
    expect(items[3].querySelector('label .hint')?.textContent).toBe('Inactive')
    expect(items[0].querySelector('.hint')).toBeNull()
    expect(container.querySelector('input[disabled]')).toBeNull()
    const spag = box(/^Spaghetti bolognese/)
    await userEvent.click(spag)
    expect(spag.checked).toBe(true)
    await userEvent.click(spag)
    expect(spag.checked).toBe(false)
  })
  it('ticked-shown', async () => {
    const p = props()
    const { container, rerender } = render(<MealSelect {...p} />)
    await userEvent.click(box(/^Homemade pizza/))
    await userEvent.click(box(/^Spaghetti bolognese/))
    await userEvent.click(screen.getByRole('button', { name: 'Make inactive' }))
    expect(p.onSetActive).toHaveBeenCalledWith(['spag', 'pizza'], false)
    await userEvent.click(box(/^Chicken salad/))
    rerender(<MealSelect {...p} meals={meals().filter((m) => m.id !== 'salad')} />)
    expect(count(container)).toBe('0 of 4 ticked')
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })
  it('actions', async () => {
    const { container } = render(<MealSelect {...props()} />)
    for (const name of ['Make inactive', 'Make active', 'Delete']) expect(screen.queryByRole('button', { name })).toBeNull()
    await userEvent.click(box(/^Spaghetti bolognese/))
    expect(screen.getByRole('button', { name: 'Make inactive' }).className).toBe('secondary')
    expect(screen.queryByRole('button', { name: 'Make active' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Delete' }).className).toBe('danger')
    await userEvent.click(box(/^Fish and chips/))
    const row = container.querySelectorAll('.choices')[1]
    expect(Array.from(row.querySelectorAll('button')).map((b) => b.textContent)).toEqual(['Make inactive', 'Make active', 'Delete'])
    expect(container.querySelector('.picked-count + .choices')).toBe(row)
  })
  it('set-active', async () => {
    const p = props()
    render(<MealSelect {...p} />)
    await userEvent.click(box(/^Chicken salad/))
    await userEvent.click(box(/^Chicken stir-fry/))
    await userEvent.click(box(/^Fish and chips/))
    await userEvent.click(screen.getByRole('button', { name: 'Make inactive' }))
    expect(p.onSetActive).toHaveBeenLastCalledWith(['stirfry', 'salad'], false)
    expect(screen.getByRole('status').textContent).toBe('2 meals made inactive.')
    expect(screen.getAllByRole('checkbox').some((b) => (b as HTMLInputElement).checked)).toBe(false)
    await userEvent.click(box(/^Fish and chips/))
    await userEvent.click(screen.getByRole('button', { name: 'Make active' }))
    expect(p.onSetActive).toHaveBeenLastCalledWith(['fish'], true)
    expect(screen.getByRole('status').textContent).toBe('1 meal made active.')
  })
  it('set-active: a failed change keeps the ticks', async () => {
    render(<MealSelect {...props({ onSetActive: vi.fn(() => false) })} />)
    await userEvent.click(box(/^Homemade pizza/))
    await userEvent.click(screen.getByRole('button', { name: 'Make inactive' }))
    expect(box(/^Homemade pizza/).checked).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('delete-confirm', async () => {
    const p = props()
    const { container } = render(<MealSelect {...p} />)
    await userEvent.click(box(/^Spaghetti bolognese/))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(p.onDelete).not.toHaveBeenCalled()
    expect(container.querySelector('.confirm p')?.textContent).toBe('Delete 1 meal? It is also taken out of this week.')
    expect(screen.getByRole('button', { name: 'Yes, delete 1 meal' }).className).toBe('danger')
    await userEvent.click(box(/^Chicken salad/))
    expect(container.querySelector('.confirm p')?.textContent).toBe('Delete 2 meals? They are also taken out of this week.')
    const keep = screen.getByRole('button', { name: 'Keep them' })
    expect(keep.className).toBe('secondary')
    await userEvent.click(keep)
    expect(container.querySelector('.confirm')).toBeNull()
    expect(box(/^Spaghetti bolognese/).checked).toBe(true)
    expect(p.onDelete).not.toHaveBeenCalled()
  })
  it('delete', async () => {
    const p = props()
    const { container } = render(<MealSelect {...p} />)
    await userEvent.click(box(/^Chicken salad/))
    await userEvent.click(box(/^Spaghetti bolognese/))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete 2 meals' }))
    expect(p.onDelete).toHaveBeenCalledWith(['spag', 'salad'])
    expect(screen.getByRole('status').textContent).toBe('2 meals deleted.')
    expect(container.querySelector('.confirm')).toBeNull()
    expect(count(container)).toBe('0 of 5 ticked')
  })
  it('delete: a failed delete keeps the ticks and the question', async () => {
    const { container } = render(<MealSelect {...props({ onDelete: vi.fn(() => false) })} />)
    await userEvent.click(box(/^Chicken salad/))
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await userEvent.click(screen.getByRole('button', { name: 'Yes, delete 1 meal' }))
    expect(container.querySelector('.confirm')).toBeTruthy()
    expect(box(/^Chicken salad/).checked).toBe(true)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('status-place', async () => {
    const { container } = render(<MealSelect {...props()} />)
    await userEvent.click(box(/^Chicken salad/))
    await userEvent.click(screen.getByRole('button', { name: 'Make inactive' }))
    expect(container.querySelector('p[role="status"] + ul.pick-list')).toBeTruthy()
  })
})
