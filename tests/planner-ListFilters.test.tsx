// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { ListFilters, type ListFiltersProps } from '../src/planner/ListFilters.tsx'
import { NO_FILTER } from '../src/planner/listFilter.ts'

const base = (extra: Partial<ListFiltersProps> = {}): ListFiltersProps => ({ filter: NO_FILTER, onFilter: vi.fn(), plans: undefined, shown: 3, total: 3, ...extra })

function Typing({ onWords }: { onWords: (words: string) => void }) {
  const [words, setWords] = useState('')
  return <ListFilters {...base()} words={words} onWords={(w) => { setWords(w); onWords(w) }} />
}

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('ListFilters: search this list', () => {
  it('words-box: a Search this list box is the first field of the row, and passes on each change', async () => {
    const onWords = vi.fn()
    const { container } = render(<Typing onWords={onWords} />)
    const box = screen.getByLabelText('Search this list') as HTMLInputElement
    expect([box.type, box.id, box.getAttribute('autocomplete'), box.hasAttribute('required')]).toEqual(['search', 'filter-words', 'off', false])
    expect(container.querySelector('.list-filters > .field')?.contains(box)).toBe(true)
    await userEvent.type(box, 'milk')
    expect(onWords).toHaveBeenLastCalledWith('milk')
    expect(box.value).toBe('milk')
  })
  it('words-box: without onWords there is no box, and without onAdvanced no Advanced search button', () => {
    render(<ListFilters {...base()} />)
    expect(screen.queryByLabelText('Search this list')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Advanced search on this list' })).toBeNull()
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('words-count: words show Showing N of M and Clear filters, which clears the filters and the words; spaces count as no words', async () => {
    const onFilter = vi.fn()
    const onWords = vi.fn()
    const { rerender } = render(<ListFilters {...base({ onFilter, shown: 1, total: 3 })} words="milk" onWords={onWords} />)
    expect(screen.getByText('Showing 1 of 3 tasks.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onFilter).toHaveBeenCalledWith(NO_FILTER)
    expect(onWords).toHaveBeenCalledWith('')
    rerender(<ListFilters {...base({ onFilter, shown: 3, total: 3 })} words="   " onWords={onWords} />)
    expect(screen.queryByText(/^Showing/)).toBeNull()
  })
  it('advanced-button: Advanced search on this list comes after the extra controls and before the Showing line', async () => {
    const onAdvanced = vi.fn()
    const { container } = render(
      <ListFilters {...base({ shown: 1, total: 3 })} words="milk" onWords={vi.fn()} onAdvanced={onAdvanced}><span>Extra</span></ListFilters>,
    )
    const button = screen.getByRole('button', { name: 'Advanced search on this list' })
    expect([button.getAttribute('type'), button.className]).toEqual(['button', 'secondary'])
    const row = Array.from(container.querySelector('.list-filters')?.children ?? [])
    expect(row.map((e) => e.tagName)).toEqual(['DIV', 'DIV', 'SPAN', 'BUTTON', 'P'])
    await userEvent.click(button)
    expect(onAdvanced).toHaveBeenCalledTimes(1)
  })
})
