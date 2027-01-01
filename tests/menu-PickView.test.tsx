// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PickView, type PickViewProps } from '../src/menu/PickView.tsx'
import { sampleMeals } from './menu-fixtures.ts'

const props = (extra: Partial<PickViewProps> = {}): PickViewProps => ({
  meals: sampleMeals(), picked: ['spag', 'stirfry', 'gone'], start: '2027-01-04', today: '2027-01-03', onToggle: vi.fn(), onDays: vi.fn(), onStartWeek: vi.fn(() => true), onFill: vi.fn(() => true), ...extra,
})

describe('PickView', () => {
  it('heading', () => {
    render(<PickView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Pick meals' }).id).toBe('view-title')
    expect(screen.getByText(/^Pick seven meals for the week\./).className).toBe('subtitle')
  })
  it('count', () => {
    const { container, rerender } = render(<PickView {...props()} />)
    expect(screen.getByText('Week starting Mon 4 Jan.')).toBeTruthy()
    expect(container.querySelector('p.picked-count')?.textContent).toBe('2 of 7 picked')
    rerender(<PickView {...props({ start: null, picked: [] })} />)
    expect(screen.queryByText(/^Week starting/)).toBeNull()
    expect(container.querySelector('p.picked-count')?.textContent).toBe('0 of 7 picked')
  })
  it('empty', () => {
    const { container } = render(<PickView {...props({ meals: [] })} />)
    expect(container.querySelector('p.empty')?.textContent).toBe('No meals yet. Add some meals first.')
    expect(screen.getByRole('link', { name: 'Add some meals' }).getAttribute('href')).toBe('#/menu/meals')
    expect(container.querySelector('ul.pick-list')).toBeNull()
  })
  it('list', async () => {
    const p = props()
    const { container } = render(<PickView {...p} />)
    const boxes = Array.from(container.querySelectorAll('ul.pick-list input[type="checkbox"]')) as HTMLInputElement[]
    expect(boxes.map((b) => b.checked)).toEqual([true, true, false, false, false])
    expect(boxes.some((b) => b.disabled)).toBe(false)
    expect(boxes[0].id).toBe('pick-spag')
    await userEvent.click(screen.getByLabelText('Homemade pizza'))
    expect(p.onToggle).toHaveBeenCalledWith('pizza')
    await userEvent.click(screen.getByLabelText('Spaghetti bolognese'))
    expect(p.onToggle).toHaveBeenLastCalledWith('spag')
  })
  it('new-week', async () => {
    const p = props()
    const { container, unmount } = render(<PickView {...p} />)
    expect(container.querySelector('details.list-tools > summary')?.textContent).toBe('Start a new week')
    const date = screen.getByLabelText('First day') as HTMLInputElement
    expect(date.value).toBe('2027-01-03')
    expect(screen.getByText('This clears the picked meals, the best-before dates, and the shopping list\'s ticks and extra items.')).toBeTruthy()
    fireEvent.change(date, { target: { value: '2027-01-11' } })
    await userEvent.click(screen.getByRole('button', { name: 'Start new week' }))
    expect(p.onStartWeek).toHaveBeenCalledWith('2027-01-11')
    expect(screen.getByRole('status').textContent).toBe('New week started.')
    unmount()
    render(<PickView {...props({ onStartWeek: vi.fn(() => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start new week' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('a saved week deleted after it was chosen does not stop a new week', async () => {
    const p = props({ saved: [{ id: 'easy', name: 'Easy week' }] })
    const { rerender } = render(<PickView {...p} />)
    await userEvent.selectOptions(screen.getByLabelText('Meals'), 'easy')
    await userEvent.click(screen.getByRole('button', { name: 'Start new week' }))
    expect(p.onStartWeek).toHaveBeenLastCalledWith('2027-01-03', 'easy')
    rerender(<PickView {...p} saved={[]} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start new week' }))
    expect(p.onStartWeek).toHaveBeenLastCalledWith('2027-01-03')
  })
  it('favourite-mark', () => {
    const meals = sampleMeals().map((m) => (m.id === 'pizza' ? { ...m, favourite: true } : m))
    const { container } = render(<PickView {...props({ meals })} />)
    const label = container.querySelector('label[for="pick-pizza"]')
    expect(label?.textContent).toBe('Homemade pizza Favourite')
    expect(label?.querySelector('span.fav-mark')?.textContent).toBe('Favourite')
    expect(container.querySelectorAll('.fav-mark')).toHaveLength(1)
  })
  it('fill', async () => {
    const p = props()
    render(<PickView {...p} />)
    expect(screen.getByText(/^Fills the empty places with a mix of main proteins/).id).toBe('fill-hint')
    const button = screen.getByRole('button', { name: 'Pick a varied week' })
    expect(button.getAttribute('aria-describedby')).toBe('fill-hint')
    await userEvent.click(button)
    expect(p.onFill).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe('Meals picked. Untick any you do not want, and tick others in their place.')
  })
  it('fill-failed', async () => {
    render(<PickView {...props({ onFill: vi.fn(() => false) })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick a varied week' }))
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('fill-hidden-when-full', () => {
    const meals = [...sampleMeals(), ...sampleMeals().map((m) => ({ ...m, id: m.id + '2' }))]
    render(<PickView {...props({ meals, picked: meals.slice(0, 7).map((m) => m.id) })} />)
    expect(screen.queryByRole('button', { name: 'Pick a varied week' })).toBeNull()
  })
  it('fill-status-stays', async () => {
    const meals = [...sampleMeals(), ...sampleMeals().map((m) => ({ ...m, id: m.id + '2' }))]
    const { rerender } = render(<PickView {...props({ meals, picked: [] })} />)
    await userEvent.click(screen.getByRole('button', { name: 'Pick a varied week' }))
    rerender(<PickView {...props({ meals, picked: meals.slice(0, 7).map((m) => m.id) })} />)
    expect(screen.getByRole('status').textContent).toMatch(/^Meals picked\./)
  })
  it('mix', () => {
    const { container, rerender } = render(<PickView {...props()} />)
    expect(container.querySelector('p.week-mix')?.textContent).toBe('Main proteins: beef 1, chicken 1.')
    rerender(<PickView {...props({ picked: [] })} />)
    expect(container.querySelector('p.week-mix')).toBeNull()
  })
})
