// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { CHANGES_MAIN_INTRO, CHANGES_NONE, CHANGES_TEST_INTRO, ChangeLogPage } from '../src/home/ChangeLogPage.tsx'
import type { Release } from '../src/shared/changelog.ts'

const at = (d: number, h: number, m: number) => new Date(2027, 0, d, h, m).toISOString()
const releases: Release[] = [
  { edition: 'main', build: 5, time: at(1, 17, 24), versions: { planner: '1.0.0' }, changes: [{ app: 'planner', text: 'Main planner change.' }] },
  { edition: 'test', build: 12, time: at(3, 9, 5), versions: { menu: '1.1.0', platform: '1.2.0' }, changes: [{ app: 'menu', text: 'Menu change.' }, { app: 'platform', text: 'Every app.' }] },
]
const headings = (c: HTMLElement) => Array.from(c.querySelectorAll('main > section > h2')).map((h) => h.textContent)
const hints = (c: HTMLElement) => Array.from(c.querySelectorAll('main > section > p.hint')).map((p) => p.textContent)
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
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['All apps', 'Planner', 'App Builder', 'Trip planner', 'Menu planner', 'Exercise planner', 'Retirement planner', 'Platform (all apps)'])
    expect(select.value).toBe('all')
    unmount()
    render(<ChangeLogPage test={true} releases={releases} />)
    expect(screen.getByText(CHANGES_TEST_INTRO)).toBeTruthy()
  })
  it('releases', () => {
    const { container, unmount } = render(<ChangeLogPage test={false} releases={releases} />)
    expect(headings(container)).toEqual(['Fri 1 Jan 2027 at 5:24 pm: Planner 1.0.0'])
    expect(hints(container)).toEqual(['Build 5'])
    unmount()
    const r = render(<ChangeLogPage test={true} releases={releases} />)
    expect(headings(r.container)).toEqual(['Sun 3 Jan 2027 at 9:05 am: Menu planner 1.1.0, Platform 1.2.0', 'Fri 1 Jan 2027 at 5:24 pm: Planner 1.0.0'])
    expect(hints(r.container)).toEqual(['Test version · Build 12', 'Main version · Build 5'])
  })
  it('labels', async () => {
    const { container } = render(<ChangeLogPage test={true} releases={releases} />)
    expect(items(container)).toEqual(['Menu planner: Menu change.', 'Every app.', 'Planner: Main planner change.'])
    await userEvent.selectOptions(screen.getByLabelText('Show changes for'), 'menu')
    expect(headings(container)).toEqual(['Sun 3 Jan 2027 at 9:05 am: Menu planner 1.1.0, Platform 1.2.0'])
    expect(items(container)).toEqual(['Menu change.', 'Every app.'])
    await userEvent.selectOptions(screen.getByLabelText('Show changes for'), 'platform')
    expect(headings(container)).toEqual(['Sun 3 Jan 2027 at 9:05 am: Platform 1.2.0'])
  })
  it('none', async () => {
    const { container } = render(<ChangeLogPage test={false} releases={releases} />)
    await userEvent.selectOptions(screen.getByLabelText('Show changes for'), 'exercise')
    expect(container.querySelector('p.empty')?.textContent).toBe(CHANGES_NONE)
    expect(headings(container)).toEqual([])
  })
  it('task-links ("Planner: release notes link to their tasks"): a change links to its task only for the person who has that task', () => {
    const one: Release[] = [{ edition: 'test', build: 9, time: at(3, 9, 5), versions: { planner: '1.0.0' }, changes: [
      { app: 'planner', text: 'Copy a list.', task: 'Planner: copy a list' }, { app: 'planner', text: 'Theirs.', task: 'Not in this Planner' }, { app: 'planner', text: 'Plain.' }] }]
    const { container, unmount } = render(<ChangeLogPage test={true} releases={one} taskLinks={new Map([['Planner: copy a list', '#/builder?task=a']])} />)
    expect(screen.getByRole('link', { name: 'Task: Planner: copy a list' }).getAttribute('href')).toBe('#/builder?task=a')
    expect(container.querySelectorAll('main > section li a')).toHaveLength(1)
    unmount()
    const plain = render(<ChangeLogPage test={true} releases={one} />)
    expect(plain.container.querySelectorAll('main > section li a')).toHaveLength(0)
  })
})
