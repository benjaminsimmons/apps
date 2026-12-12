// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CHANGES_MAIN_INTRO, CHANGES_NONE, CHANGES_TEST_INTRO, ChangeLogPage } from '../src/home/ChangeLogPage.tsx'
import type { Release } from '../src/shared/changelog.ts'

const releases: Release[] = [
  { edition: 'main', version: 5, date: '2027-01-01', changes: [{ app: 'planner', text: 'Main planner change.' }] },
  { edition: 'test', version: 12, date: '2027-01-03', changes: [{ app: 'menu', text: 'Menu change.' }, { app: 'all', text: 'Every app.' }] },
]
const headings = (c: HTMLElement) => Array.from(c.querySelectorAll('main > section > h2')).map((h) => h.textContent)
const items = (c: HTMLElement) => Array.from(c.querySelectorAll('main > section li')).map((li) => li.textContent)

describe('ChangeLogPage', () => {
  it('top-bar', () => {
    const { container } = render(<ChangeLogPage test={false} releases={releases} />)
    expect(container.querySelector(':scope > header.topbar > a.brand')?.getAttribute('href')).toBe('#/')
    expect(container.querySelector('main#main.page')?.getAttribute('tabindex')).toBe('-1')
  })
  it('heading', () => {
    const { unmount } = render(<ChangeLogPage test={false} releases={releases} />)
    expect(screen.getByRole('heading', { level: 1, name: 'What changed' }).id).toBe('view-title')
    expect(screen.getByText(CHANGES_MAIN_INTRO)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to all apps' }).getAttribute('href')).toBe('#/')
    const select = screen.getByLabelText('Show changes for') as HTMLSelectElement
    expect(select.id).toBe('changes-app')
    expect(select.closest('div.field')).toBeTruthy()
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['All apps', 'Planner', 'Trip planner', 'Menu planner', 'Exercise planner'])
    expect(select.value).toBe('all')
    unmount()
    render(<ChangeLogPage test={true} releases={releases} />)
    expect(screen.getByText(CHANGES_TEST_INTRO)).toBeTruthy()
  })
  it('releases', () => {
    const { container, unmount } = render(<ChangeLogPage test={false} releases={releases} />)
    expect(headings(container)).toEqual(['Version 5, Fri 1 Jan 2027'])
    expect(container.querySelector('main > section p.hint')).toBeNull()
    unmount()
    const r = render(<ChangeLogPage test={true} releases={releases} />)
    expect(headings(r.container)).toEqual(['Version 12, Sun 3 Jan 2027', 'Version 5, Fri 1 Jan 2027'])
    expect(Array.from(r.container.querySelectorAll('main > section p.hint')).map((p) => p.textContent)).toEqual(['Test version', 'Main version'])
  })
  it('labels', async () => {
    const { container } = render(<ChangeLogPage test={true} releases={releases} />)
    expect(items(container)).toEqual(['Menu planner: Menu change.', 'Every app.', 'Planner: Main planner change.'])
    await userEvent.selectOptions(screen.getByLabelText('Show changes for'), 'menu')
    expect(headings(container)).toEqual(['Version 12, Sun 3 Jan 2027'])
    expect(items(container)).toEqual(['Menu change.', 'Every app.'])
  })
  it('none', async () => {
    const { container } = render(<ChangeLogPage test={false} releases={releases} />)
    await userEvent.selectOptions(screen.getByLabelText('Show changes for'), 'exercise')
    expect(container.querySelector('p.empty')?.textContent).toBe(CHANGES_NONE)
    expect(headings(container)).toEqual([])
  })
})
