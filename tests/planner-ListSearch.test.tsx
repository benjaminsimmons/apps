// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ListSearch } from '../src/planner/ListSearch.tsx'

// "Filters should be included in the expandable and collapsible list option to save space on screen"
describe('ListSearch', () => {
  it('box: a labelled Search this list box shows the words and passes on each change', async () => {
    const onWords = vi.fn()
    render(<ListSearch words="mil" onWords={onWords} />)
    const box = screen.getByLabelText('Search this list') as HTMLInputElement
    expect([box.type, box.id, box.getAttribute('autocomplete'), box.value]).toEqual(['search', 'filter-words', 'off', 'mil'])
    await userEvent.type(box, 'k')
    expect(onWords).toHaveBeenLastCalledWith('milk')
  })
  it('advanced: the Advanced search on this list button comes after the box and calls onAdvanced once; without it there is no button', async () => {
    const onAdvanced = vi.fn()
    const { container, rerender } = render(<ListSearch words="" onWords={vi.fn()} onAdvanced={onAdvanced} />)
    const button = screen.getByRole('button', { name: 'Advanced search on this list' })
    expect([button.getAttribute('type'), button.className]).toEqual(['button', 'secondary'])
    expect(container.querySelector('.field + button')).toBe(button)
    await userEvent.click(button)
    expect(onAdvanced).toHaveBeenCalledTimes(1)
    rerender(<ListSearch words="" onWords={vi.fn()} />)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
