// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { WeekView, type WeekViewProps } from '../src/menu/WeekView.tsx'
import { planDays, type PlanDay } from '../src/menu/views.ts'
import { sampleData, sampleMeal, sampleWeek } from './menu-fixtures.ts'

const days = (): PlanDay[] => planDays({ ...sampleData(), weeks: [sampleWeek({ bestBefore: { 'chicken thigh': '2027-01-05', 'cos lettuce': '2027-01-05' } })] }).filter((d) => d !== null)
const props = (extra: Partial<WeekViewProps> = {}): WeekViewProps => ({ days: days(), hasDates: true, byHand: false, onMove: vi.fn(), onSort: vi.fn(), ...extra })
const seven = (): PlanDay[] => Array.from({ length: 7 }, (_, i) => ({
  date: '2027-01-0' + String(4 + i), label: 'Day ' + String(i), meal: sampleMeal('m' + String(i), 'Meal ' + String(i), []), useBy: null, late: false,
}))

describe('WeekView', () => {
  it('section', () => {
    const { container } = render(<WeekView {...props()} />)
    expect(container.querySelector('section.week')?.getAttribute('aria-labelledby')).toBe('view-title')
    expect(screen.getByRole('heading', { level: 1, name: 'This week' }).id).toBe('view-title')
  })
  it('empty', () => {
    const { container } = render(<WeekView {...props({ days: [], hasDates: false })} />)
    expect(screen.getByText('No meals picked yet.').className).toBe('empty')
    expect(screen.getByRole('link', { name: "Pick this week's meals" }).getAttribute('href')).toBe('#/menu/pick')
    expect(container.querySelector('ol')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('empty with no mealsState defaults to some', () => {
    render(<WeekView {...props({ days: [], hasDates: false })} />)
    expect(screen.getByText('No meals picked yet.')).toBeTruthy()
    expect(screen.getByRole('link', { name: "Pick this week's meals" })).toBeTruthy()
  })
  it('empty with mealsState none', () => {
    render(<WeekView {...props({ days: [], hasDates: false, mealsState: 'none' })} />)
    expect(screen.getByText('Welcome. Start by adding the meals you like to cook. Then pick some for the week, and the shopping list is made from their ingredients.').className).toBe('empty')
    const link = screen.getByRole('link', { name: 'Add your first meal' })
    expect(link.getAttribute('href')).toBe('#/menu/meals')
    expect(link.className).toBe('button')
    expect(screen.queryByText('No meals picked yet.')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sort by best-before dates' })).toBeNull()
  })
  it('empty with mealsState inactive', () => {
    render(<WeekView {...props({ days: [], hasDates: false, mealsState: 'inactive' })} />)
    expect(screen.getByText('Every meal is inactive. Make some active on the Meals page, then pick them for the week.').className).toBe('empty')
    const link = screen.getByRole('link', { name: 'Open Meals' })
    expect(link.getAttribute('href')).toBe('#/menu/meals')
    expect(link.className).toBe('button')
    expect(screen.queryByText('No meals picked yet.')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sort by best-before dates' })).toBeNull()
  })
  it('empty with mealsState some has no button class', () => {
    render(<WeekView {...props({ days: [], hasDates: false, mealsState: 'some' })} />)
    expect(screen.getByText('No meals picked yet.')).toBeTruthy()
    const link = screen.getByRole('link', { name: "Pick this week's meals" })
    expect(link.className).toBe('')
    expect(screen.queryByRole('button', { name: 'Sort by best-before dates' })).toBeNull()
  })
  it('all three empty cases have exactly one button link and no sort button', () => {
    for (const state of ['none', 'inactive', 'some'] as const) {
      const { container } = render(<WeekView {...props({ days: [], hasDates: false, mealsState: state })} />)
      const buttonLinks = container.querySelectorAll('a.button')
      expect(buttonLinks.length, `button links for ${state}`).toBe(state === 'some' ? 0 : 1)
      expect(screen.queryByRole('button', { name: 'Sort by best-before dates' }), `sort button for ${state}`).toBeNull()
    }
  })
  it('subtitle', () => {
    const { rerender } = render(<WeekView {...props()} />)
    expect(screen.getByText('Meals with the soonest best-before dates come first.').className).toBe('subtitle')
    rerender(<WeekView {...props({ byHand: true })} />)
    expect(screen.getByText('In the order you set.').className).toBe('subtitle')
  })
  it('pick-more', () => {
    const { container, rerender } = render(<WeekView {...props()} />)
    expect(screen.getByRole('link', { name: 'Pick more' }).parentElement?.textContent).toBe('4 of 7 meals picked. Pick more')
    rerender(<WeekView {...props({ days: seven() })} />)
    expect(screen.queryByRole('link', { name: 'Pick more' })).toBeNull()
    expect(container.querySelectorAll('li.plan-day')).toHaveLength(7)
  })
  it('no-dates', () => {
    const { rerender } = render(<WeekView {...props({ hasDates: false })} />)
    const link = screen.getByRole('link', { name: 'Record them after shopping' })
    expect(link.getAttribute('href')).toBe('#/menu/dates')
    expect(link.parentElement?.textContent).toBe('No best-before dates yet. Record them after shopping.')
    rerender(<WeekView {...props({ hasDates: false, datesToCheck: false })} />)
    expect(screen.queryByRole('link', { name: 'Record them after shopping' }), 'no food to date').toBeNull()
    rerender(<WeekView {...props()} />)
    expect(screen.queryByRole('link', { name: 'Record them after shopping' })).toBeNull()
  })
  it('plan', () => {
    const { container } = render(<WeekView {...props()} />)
    const items = Array.from(container.querySelectorAll('ol.week-plan > li'))
    expect(items.map((li) => li.className)).toEqual(['plan-day', 'plan-day', 'plan-day late', 'plan-day'])
    expect(items.map((li) => li.querySelector('.day-label')?.textContent)).toEqual(['Mon 4 Jan', 'Tue 5 Jan', 'Wed 6 Jan', 'Thu 7 Jan'])
    expect(items.map((li) => li.querySelector('.meal-name a')?.textContent)).toEqual(['Spaghetti bolognese', 'Chicken stir-fry', 'Chicken salad', 'Fish and chips'])
    expect(items[1].querySelector('.meal-name a')?.getAttribute('href')).toBe('#/menu/meal/stirfry')
    expect(items.map((li) => li.querySelector('.use-by')?.textContent ?? null)).toEqual([null, 'Best before Tue 5 Jan', 'Best before Tue 5 Jan', null])
    expect(items.map((li) => li.querySelector('.late-note')?.textContent ?? null)).toEqual([null, null, 'Past its best-before by then', null])
    expect(items[0].querySelectorAll('.moves > button.secondary')).toHaveLength(2)
  })
  it('moves', async () => {
    const p = props()
    render(<WeekView {...p} />)
    const first = screen.getByRole('button', { name: 'Move Spaghetti bolognese earlier' }) as HTMLButtonElement
    expect(first.textContent).toBe('Earlier')
    expect(first.disabled).toBe(true)
    expect((screen.getByRole('button', { name: 'Move Fish and chips later' }) as HTMLButtonElement).disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Move Chicken salad earlier' }))
    expect(p.onMove).toHaveBeenCalledWith('salad', -1, 2)
    const later = screen.getByRole('button', { name: 'Move Spaghetti bolognese later' })
    expect(later.textContent).toBe('Later')
    expect(later.getAttribute('type')).toBe('button')
    await userEvent.click(later)
    expect(p.onMove).toHaveBeenLastCalledWith('spag', 1, 0)
  })
  it('sort', async () => {
    const p = props()
    const { container } = render(<WeekView {...p} />)
    const sort = screen.getByRole('button', { name: 'Sort by best-before dates' })
    expect(sort.previousElementSibling).toBe(container.querySelector('ol.week-plan'))
    await userEvent.click(sort)
    expect(p.onSort).toHaveBeenCalledTimes(1)
  })
})
