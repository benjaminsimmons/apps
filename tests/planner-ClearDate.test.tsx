// @vitest-environment jsdom
import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ClearDate } from '../src/planner/ClearDate.tsx'

function Form({ onChange }: { onChange: () => void }) {
  const [due, setDue] = useState('2027-03-04')
  return (
    <form onChange={onChange}>
      <input id="due" type="date" aria-label="Due" value={due} onChange={(e) => setDue(e.target.value)} /><ClearDate box="due" what="due date" />
      <input id="own" type="datetime-local" aria-label="Own" defaultValue="2027-03-04T09:00" /><ClearDate box="own" what="reminder" />
      <output>{due}</output>
    </form>
  )
}
const value = (label: string) => (screen.getByLabelText(label) as HTMLInputElement).value

describe('ClearDate', () => {
  it('clear', async () => {
    const onChange = vi.fn()
    render(<Form onChange={onChange} />)
    const button = screen.getByRole('button', { name: 'Clear due date' })
    expect([button.className, button.getAttribute('type')]).toEqual(['secondary', 'button'])
    await userEvent.click(button)
    expect([value('Due'), screen.getByRole('status').textContent, value('Own')]).toEqual(['', '', '2027-03-04T09:00'])
    expect(onChange).toHaveBeenCalledTimes(1)
    await userEvent.click(button)
    expect(onChange).toHaveBeenCalledTimes(1)
  })
  it('a box React does not control', async () => {
    const onChange = vi.fn()
    render(<Form onChange={onChange} />)
    await userEvent.click(screen.getByRole('button', { name: 'Clear reminder' }))
    expect([value('Own'), value('Due')]).toEqual(['', '2027-03-04'])
    expect(onChange).toHaveBeenCalledTimes(1)
  })
})
