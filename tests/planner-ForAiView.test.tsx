// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ForAiView, PAGES } from '../src/planner/ForAiView.tsx'
import { CSV_HEADER } from '../src/planner/transfer.ts'

const url = 'https://example.test/apps/'
describe('ForAiView', () => {
  it('heading', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Planner: notes for AI assistants' }).id).toBe('view-title')
    expect(screen.getByText(/^This page tells an AI assistant how to use Planner/).textContent).toContain('Do not change settings unless the person asks.')
  })
  it('pages', () => {
    expect(PAGES).toEqual([
      { view: 'my-day', name: 'My Day' }, { view: 'important', name: 'Important' }, { view: 'planned', name: 'Planned' },
      { view: 'summary', name: 'Summary (plain text)' }, { view: 'transfer', name: 'Import and export' }, { view: 'settings', name: 'Settings' },
      { view: 'guide', name: 'Guide' }, { view: 'how-it-works', name: 'How it works' },
      { view: 'focus', name: 'Focus plans (when planning extras are on)' },
    ])
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('link', { name: 'Summary (plain text)' }).getAttribute('href')).toBe(url + '#/planner/summary')
    expect(screen.getAllByRole('link')).toHaveLength(13)
    expect(screen.getByText('To search, open ' + url + '#/planner/search?q= followed by the words.')).toBeTruthy()
  })
  it('adding', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Adding tasks' })).toBeTruthy()
    expect(screen.getByText(/^Open Import and export, paste the tasks into the "Tasks to import" box/)).toBeTruthy()
    expect(screen.getByText(/on My Day, Important, Planned or any list and press Enter; choose Repeat beside it first for a repeating task\. To give a task a size or token amounts on screen, the person must first tick "Show areas, priorities and Focus plans" in Settings; then Size, Tokens \(estimate\) and Tokens \(actual\) appear in the task's details\. Tokens can be typed as 200k or 1\.5M\.$/)).toBeTruthy()
  })
  it('paste-format', () => {
    const { container } = render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Paste format' })).toBeTruthy()
    expect(container.querySelector('pre')?.textContent?.trim()).toBe(
      'Title,List,Due,Notes,Important,Done\nPay the water bill,Home,2027-03-14,Check the amount first,yes,no\nBook a dentist visit,Health,,,no,no',
    )
  })
  it('export-format', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByText(/^Download backup saves a JSON file/).textContent).toContain(CSV_HEADER.join(', ') + '.')
  })
  it('file-fields', () => {
    render(<ForAiView appUrl={url} />)
    const blocks: [string, string][] = [
      ['Order, Done when, size and tokens', "A task in the backup file can also have rank, a number that sets its place in its list (lower comes first; set on a list page with Reorder, by dragging a task onto another or with the up and down arrows, then Done); doneWhen, the \"Done when\" text in task details; estimate, its size, which is H (more than four hours), M (one to four hours) or L (under an hour); tokenEstimate, the AI tokens it is expected to use; and tokensActual, the AI tokens it really used; and importantRank, its place in Important (set there with Reorder and dragging), which is separate from its place in its own list. Both token fields are whole numbers of 0 or more, such as 200000. Leave out any of these a task does not have."],
      ['List order and Focus plan lists', "A list can have rank too, a number that sets its place in the menu (lower comes first; lists without one come after). The person can also drag lists into order in the menu, which sets the same rank. A Focus plan can have listId, the id of the list it is the plan for; the Focus page shows that list's name. Which tasks are in a plan is still set by each task's focusId."],
      ['Your own fields and changes to the file', 'Fields Planner does not know are kept as they are when it saves, so you can add your own. When the saved file changes, Planner shows the change within a minute, or as soon as the person comes back to the page; no reload is needed. To see it at once, press Refresh at the top of the page: it says Updated, Up to date or Could not read the file. If the person pressed Let Claude edit in Settings, work in your own copy instead: the file planner-claude.json beside theirs (in Google Drive it is named with their address, ending -planner-claude.json). Read their file but never write it. Save the whole data, with your changes, to your copy, rewriting that file in place rather than deleting or replacing it, because Planner can only read a file it made. Planner merges your copy in, the most recent change winning.'],
    ]
    let el: Element | null | undefined = screen.getByRole('heading', { level: 2, name: blocks[0][0] })
    for (const [heading, text] of blocks) {
      expect(el?.tagName, heading).toBe('H2')
      expect(el?.textContent).toBe(heading)
      expect(el?.nextElementSibling?.tagName, heading).toBe('P')
      expect(el?.nextElementSibling?.textContent, heading).toBe(text)
      el = el?.nextElementSibling?.nextElementSibling
    }
    expect(el?.textContent).toBe('File formats')
  })
  it('schemas', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'File formats' })).toBeTruthy()
    for (const [name, app] of [['Planner', 'planner'], ['Trip planner', 'trip'], ['Menu planner', 'menu'], ['Exercise planner', 'exercise']]) {
      const link = screen.getByRole('link', { name })
      expect(link.getAttribute('href')).toBe(url + 'schemas/' + app + '.schema.json')
      expect(link.getAttribute('rel')).toBe('noreferrer')
    }
  })
})
