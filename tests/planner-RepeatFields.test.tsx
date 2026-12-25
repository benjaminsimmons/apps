// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { RepeatFields } from '../src/planner/RepeatFields.tsx'

describe('RepeatFields', () => {
  it('every', () => {
    const onChange = vi.fn()
    const { rerender } = render(<RepeatFields rule={{ every: 2, unit: 'days' }} onChange={onChange} />)
    const box = screen.getByLabelText('Repeat every') as HTMLInputElement
    expect([box.type, box.min, box.max, box.value]).toEqual(['number', '1', '99', '2'])
    fireEvent.change(box, { target: { value: '5' } })
    expect(onChange).toHaveBeenLastCalledWith({ every: 5, unit: 'days' })
    fireEvent.change(box, { target: { value: '' } })
    expect(onChange).toHaveBeenLastCalledWith({ every: 0, unit: 'days' })
    rerender(<RepeatFields rule={{ every: 0, unit: 'days' }} onChange={onChange} />)
    expect(box.value).toBe('')
  })
  it('unit', async () => {
    const onChange = vi.fn()
    render(<RepeatFields rule={{ every: 2, unit: 'weeks', days: [1] }} onChange={onChange} />)
    const unit = screen.getByLabelText('Repeat unit') as HTMLSelectElement
    expect(Array.from(unit.options).map((o) => [o.value, o.text])).toEqual([['days', 'Days'], ['weeks', 'Weeks'], ['months', 'Months'], ['years', 'Years']])
    await userEvent.selectOptions(unit, 'months')
    expect(onChange).toHaveBeenLastCalledWith({ every: 2, unit: 'months' })
  })
  it('weekdays', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<RepeatFields rule={{ every: 1, unit: 'weeks', days: [3, 7] }} onChange={onChange} />)
    expect(screen.getAllByRole('checkbox').map((c) => (c as HTMLInputElement).checked)).toEqual([false, false, true, false, false, false, true])
    await userEvent.click(screen.getByLabelText('Monday'))
    expect(onChange).toHaveBeenLastCalledWith({ every: 1, unit: 'weeks', days: [1, 3, 7] })
    await userEvent.click(screen.getByLabelText('Sunday'))
    expect(onChange).toHaveBeenLastCalledWith({ every: 1, unit: 'weeks', days: [3] })
    rerender(<RepeatFields rule={{ every: 1, unit: 'years' }} onChange={onChange} />)
    expect(screen.queryAllByRole('checkbox')).toEqual([])
  })
})
