// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { PickView, type PickViewProps } from '../src/menu/PickView.tsx'
import type { Meal } from '../src/menu/types.ts'
import { sampleMeals } from './menu-fixtures.ts'

const resting = (ids: string[]): Meal[] => sampleMeals().map((m) => (ids.includes(m.id) ? { ...m, inactive: true } : m))
const props = (extra: Partial<PickViewProps> = {}): PickViewProps => ({
  meals: resting(['salad', 'pizza']), picked: ['spag', 'salad'], start: '2027-01-04', today: '2027-01-03',
  onToggle: vi.fn(), onDays: vi.fn(), onStartWeek: vi.fn(() => true), onFill: vi.fn(() => true), ...extra,
})

describe('PickView: inactive meals', () => {
  it('active-only', () => {
    const { container } = render(<PickView {...props()} />)
    expect(Array.from(container.querySelectorAll('.pick-list label')).map((l) => l.textContent)).toEqual(['Spaghetti bolognese', 'Chicken stir-fry', 'Fish and chips'])
    expect(container.querySelector('#pick-salad')).toBeNull()
    expect(container.querySelector('#pick-pizza')).toBeNull()
    expect(container.querySelector('.picked-count')?.textContent).toBe('1 of 7 picked')
    expect(container.querySelector('.week-mix')?.textContent).toBe('Main proteins: beef 1.')
  })
  it('all-inactive', () => {
    const { container } = render(<PickView {...props({ meals: resting(['spag', 'stirfry', 'salad', 'fish', 'pizza']) })} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pick meals' })).toBeTruthy()
    const empty = container.querySelector('p.empty')
    expect(empty?.textContent).toBe('Every meal is inactive. Make some active on the Meals page first.')
    const link = screen.getByRole('link', { name: 'Make some active' })
    expect(link.getAttribute('href')).toBe('#/menu/meals')
    expect(container.querySelector('ul')).toBeNull()
    expect(container.querySelector('.picked-count')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pick a varied week' })).toBeNull()
  })
})
