// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { FilterNote } from '../src/planner/FilterNote.tsx'

// "Filters should be included in the expandable and collapsible list option to save space on screen"
describe('FilterNote', () => {
  it('line: says how many tasks show out of how many, with one task in the singular', () => {
    const { container, rerender } = render(<FilterNote shown={1} total={3} onClear={() => undefined} />)
    const line = container.querySelector('p.filter-note')
    expect(line?.textContent).toBe('Showing 1 of 3 tasks. Clear filters')
    expect(screen.getByText('Showing 1 of 3 tasks.')).toBe(line)
    expect(line?.hasAttribute('role')).toBe(false)
    rerender(<FilterNote shown={1} total={1} onClear={() => undefined} />)
    expect(container.querySelector('p.filter-note')?.textContent).toBe('Showing 1 of 1 task. Clear filters')
    rerender(<FilterNote shown={0} total={0} onClear={() => undefined} />)
    expect(container.querySelector('p.filter-note')?.textContent).toBe('Showing 0 of 0 tasks. Clear filters')
  })
  it('clear: Clear filters is a secondary button inside the line that calls onClear once', async () => {
    const onClear = vi.fn()
    const { container } = render(<FilterNote shown={2} total={5} onClear={onClear} />)
    const button = screen.getByRole('button', { name: 'Clear filters' })
    expect([button.getAttribute('type'), button.className]).toEqual(['button', 'secondary'])
    expect(container.querySelector('p.filter-note')?.contains(button)).toBe(true)
    await userEvent.click(button)
    expect(onClear).toHaveBeenCalledTimes(1)
  })
})
