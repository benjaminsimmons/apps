// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CodingSwitch } from '../src/planner/CodingSwitch.tsx'

afterEach(cleanup)

// "Planner: a setting that turns on coding with AI".
describe('planner CodingSwitch', () => {
  it('switch: the section has the Coding with AI switch, says what it shows, and reports a change', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<CodingSwitch on={false} onChange={onChange} />)
    const box = screen.getByLabelText('Turn on coding with AI') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.getByRole('region', { name: 'Coding with AI' }).textContent).toContain('It is off unless you turn it on')
    await userEvent.click(box)
    expect(onChange).toHaveBeenCalledWith(true)
    rerender(<CodingSwitch on={true} onChange={onChange} />)
    expect((screen.getByLabelText('Turn on coding with AI') as HTMLInputElement).checked).toBe(true)
  })
})
