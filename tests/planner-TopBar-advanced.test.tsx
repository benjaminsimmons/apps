// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TopBar, type TopBarProps } from '../src/planner/TopBar.tsx'

const props = (extra: Partial<TopBarProps> = {}): TopBarProps => ({
  menuOpen: false, onMenu: vi.fn(), saveState: 'saved', query: '', onSearch: vi.fn(() => undefined), onRefresh: vi.fn(async () => 'Up to date'), ...extra,
})

// "Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"
describe('TopBar: Advanced search', () => {
  it('advanced: the Advanced button sits after the search box, in the form, and opens Advanced search with the text as typed, without searching', async () => {
    const onSearch = vi.fn()
    const onAdvanced = vi.fn()
    const { container } = render(<TopBar {...props({ onSearch, onAdvanced, query: 'milk' })} />)
    const button = screen.getByRole('button', { name: 'Advanced search' })
    expect(button.textContent).toBe('Advanced')
    expect(button.getAttribute('type')).toBe('button')
    expect(button.className).toBe('secondary advanced-open')
    expect(button.parentElement).toBe(screen.getByRole('search'))
    expect(button.previousElementSibling).toBe(screen.getByLabelText('Search tasks'))
    const box = screen.getByLabelText('Search tasks')
    await userEvent.clear(box)
    await userEvent.type(box, ' paint ')
    await userEvent.click(button)
    expect(onAdvanced).toHaveBeenCalledWith(' paint ')
    expect(onSearch).not.toHaveBeenCalled()
    const header = container.querySelector('header.topbar')
    expect(Array.from(header?.children ?? []).map((e) => e.className)).toEqual(['menu-button', 'brand', 'search-open', 'search', 'refresh', 'refresh-note', 'save-state', 'install-link', 'all-apps'])
  })
  it('advanced: without onAdvanced there is no Advanced button, and Enter still searches', async () => {
    const onSearch = vi.fn()
    render(<TopBar {...props({ onSearch })} />)
    expect(screen.queryByRole('button', { name: 'Advanced search' })).toBeNull()
    await userEvent.type(screen.getByLabelText('Search tasks'), 'bins{Enter}')
    expect(onSearch).toHaveBeenCalledWith('bins')
  })
})
