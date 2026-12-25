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
  // "Planner: Start work only on development tasks, so a mixed sprint never sends personal tasks to the runner".
  it('dev-areas: while on, each area has a box; none chosen yet ticks them all, and a change reports the areas ticked', async () => {
    const onDevAreas = vi.fn()
    const areas = [{ id: 'apps', name: 'Apps' }, { id: 'home', name: 'Home' }]
    render(<CodingSwitch on onChange={vi.fn()} areas={areas} onDevAreas={onDevAreas} />)
    expect(screen.getByRole('group', { name: 'Development areas' })).toBeTruthy()
    expect((screen.getByLabelText('Home') as HTMLInputElement).checked).toBe(true)
    await userEvent.click(screen.getByLabelText('Home'))
    expect(onDevAreas).toHaveBeenCalledWith(['apps'])
  })
  it('dev-areas-off: with coding with AI off, no areas are shown', () => {
    render(<CodingSwitch on={false} onChange={vi.fn()} areas={[{ id: 'apps', name: 'Apps' }]} devAreas={['apps']} />)
    expect(screen.queryByRole('group', { name: 'Development areas' })).toBeNull()
  })
})
