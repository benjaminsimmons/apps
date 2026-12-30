// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { DatesView, type DatesViewProps } from '../src/menu/DatesView.tsx'
import { weekItems } from '../src/menu/views.ts'
import type { DateEntry } from '../src/menu/week.ts'
import { checkAll, sampleData, sampleWeek } from './menu-fixtures.ts'

const items = weekItems({ ...sampleData(), meals: checkAll(sampleData().meals), weeks: [sampleWeek({ bestBefore: { 'chicken thigh': '2027-01-05' } })] })
const props = (extra: Partial<DatesViewProps> = {}): DatesViewProps => ({
  items, listener: null, readWithAi: null, today: '2026-12-28', onRecord: vi.fn<(entries: DateEntry[]) => boolean>(() => true), ...extra,
})
const say = async (text: string): Promise<void> => {
  await userEvent.click(screen.getByLabelText('Foods and their dates'))
  await userEvent.paste(text)
  await userEvent.click(screen.getByRole('button', { name: 'Read the dates' }))
}

describe('DatesView', () => {
  it('heading', () => {
    render(<DatesView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Best-before dates' }).id).toBe('view-title')
  })
  it('no-week', () => {
    const { container } = render(<DatesView {...props({ items: [] })} />)
    expect(container.querySelector('p.empty')?.textContent).toBe("No meals picked yet, so there is nothing to match the dates to. Pick this week's meals")
    expect(screen.getByRole('link', { name: "Pick this week's meals" }).getAttribute('href')).toBe('#/menu/pick')
    expect(screen.queryByLabelText('Foods and their dates')).toBeNull()
  })
  it('nothing-to-check: meals picked with nothing that goes off soon', () => {
    render(<DatesView {...props({ items: [], nothingToCheck: true })} />)
    expect(screen.getByText(/^None of this week's food goes off within the week/).textContent).toContain('tick or untick "Check its best-before date"')
    expect(screen.queryByRole('link', { name: "Pick this week's meals" })).toBeNull()
  })
  it('intro', () => {
    const { container } = render(<DatesView {...props()} />)
    expect(screen.getByText(/^After shopping, open the fridge/).className).toBe('subtitle')
    expect(container.querySelector('div.speak')).toBeTruthy()
  })
  it('match', async () => {
    const onRecord = vi.fn<(entries: DateEntry[]) => boolean>(() => true)
    render(<DatesView {...props({ onRecord })} />)
    await say('mince meat 1st Jan, chicken 2nd Jan, tomatoes 3rd Jan')
    expect(onRecord).toHaveBeenCalledTimes(1)
    expect(onRecord).toHaveBeenCalledWith([{ key: 'beef mince', date: '2027-01-01' }, { key: 'chicken thigh', date: '2027-01-02' }])
    await userEvent.clear(screen.getByLabelText('Foods and their dates'))
    await say('milk 4th Jan')
    expect(onRecord).toHaveBeenCalledTimes(1)
  })
  it('saved', async () => {
    const { container, unmount } = render(<DatesView {...props()} />)
    await say('mince meat 1st Jan, chicken 2nd Jan')
    const status = screen.getByRole('status')
    expect(status.textContent).toBe('Saved: Beef mince Fri 1 Jan, Chicken thighs Sat 2 Jan.')
    expect(status.previousElementSibling).toBe(container.querySelector('div.speak'))
    unmount()
    render(<DatesView {...props({ onRecord: vi.fn<(entries: DateEntry[]) => boolean>(() => false) })} />)
    await say('mince meat 1st Jan')
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('unmatched', async () => {
    const onRecord = vi.fn<(entries: DateEntry[]) => boolean>(() => true)
    const { container } = render(<DatesView {...props({ onRecord })} />)
    await say('tomatoes 3rd Jan, milk 4th Jan')
    expect(onRecord).not.toHaveBeenCalled()
    expect(screen.getByRole('heading', { level: 2, name: 'Which food is this?' })).toBeTruthy()
    const rows = container.querySelectorAll('div.unmatched li')
    expect(rows).toHaveLength(2)
    const pick = screen.getByLabelText('tomatoes, Sun 3 Jan') as HTMLSelectElement
    expect(pick.id).toBe('unmatched-0')
    expect(pick.options[0].textContent).toBe('Choose a food')
    expect(pick.options[0].value).toBe('')
    expect(Array.from(pick.options).slice(1).map((o) => o.value)).toEqual(items.map((i) => i.key))
    await userEvent.click(screen.getAllByRole('button', { name: 'Save' })[0])
    expect(onRecord).not.toHaveBeenCalled()
    await userEvent.selectOptions(pick, 'cherry tomato')
    await userEvent.click(screen.getAllByRole('button', { name: 'Save' })[0])
    expect(onRecord).toHaveBeenCalledWith([{ key: 'cherry tomato', date: '2027-01-03' }])
    expect(container.querySelectorAll('div.unmatched li')).toHaveLength(1)
    const skip = screen.getByRole('button', { name: 'Skip' })
    expect(skip.className).toBe('secondary')
    await userEvent.click(skip)
    expect(container.querySelector('div.unmatched')).toBeNull()
  })
  it('by-hand', () => {
    const onRecord = vi.fn<(entries: DateEntry[]) => boolean>(() => true)
    const { container } = render(<DatesView {...props({ onRecord })} />)
    expect(screen.getByRole('heading', { level: 2, name: "This week's food" })).toBeTruthy()
    const inputs = Array.from(container.querySelectorAll('ul.date-items input[type="date"]')) as HTMLInputElement[]
    expect(inputs).toHaveLength(items.length)
    expect(inputs[3].id).toBe('bb-3')
    expect((screen.getByLabelText('Chicken thighs') as HTMLInputElement).value).toBe('2027-01-05')
    expect((screen.getByLabelText('Beef mince') as HTMLInputElement).value).toBe('')
    fireEvent.change(screen.getByLabelText('Beef mince'), { target: { value: '2027-01-06' } })
    expect(onRecord).toHaveBeenCalledWith([{ key: 'beef mince', date: '2027-01-06' }])
    fireEvent.change(screen.getByLabelText('Chicken thighs'), { target: { value: '' } })
    expect(onRecord).toHaveBeenLastCalledWith([{ key: 'chicken thigh', date: '' }])
  })
})
