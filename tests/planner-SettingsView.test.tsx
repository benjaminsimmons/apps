// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SettingsView, type SettingsViewProps } from '../src/planner/SettingsView.tsx'

const props = (extra: Partial<SettingsViewProps> = {}): SettingsViewProps => ({
  storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(),
  extras: false, onExtras: vi.fn(), hasGeminiKey: false, onGeminiKey: vi.fn(), ...extra,
})

describe('SettingsView', () => {
  it('heading', () => {
    render(<SettingsView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' }).id).toBe('view-title')
  })
  it('storage', async () => {
    const p = props()
    const { container, rerender } = render(<SettingsView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Where your tasks are saved' })).toBeTruthy()
    expect(container.querySelector('strong')?.textContent).toBe('This browser')
    expect(screen.getByText(/^This browser keeps tasks on this device only\./)).toBeTruthy()
    expect(screen.getByText(/The folder is remembered, so you choose it once\. If the browser needs your OK to open it again, press Open the folder in the notice at the top\. Google Drive keeps them in your own Drive, so your phone and your computers share them\. With a folder or Google Drive, each device also keeps its own copy, so the app works with no internet and syncs when it is back\. This choice is for all the apps\.$/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    expect(p.onUseBrowser).toHaveBeenCalled()
    expect(p.onUseFolder).toHaveBeenCalled()
    expect(p.onUseDrive).toHaveBeenCalled()
    rerender(<SettingsView {...props({ canUseFolder: false })} />)
    expect(screen.queryByRole('button', { name: 'Use a folder' })).toBeNull()
    rerender(<SettingsView {...({ ...props(), onUseDrive: null } as unknown as SettingsViewProps)} />)
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
    expect(screen.getByText(/Google Drive for desktop, so your tasks sync to your other computers\. The folder is remembered/)).toBeTruthy()
  })
  it('ordering', async () => {
    const onMoveButtons = vi.fn()
    const { rerender } = render(<SettingsView {...props()} />)
    expect(screen.queryByLabelText('Show move up and down buttons')).toBeNull()
    rerender(<SettingsView {...props({ onMoveButtons })} />)
    const box = screen.getByLabelText('Show move up and down buttons') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.getByText('Tasks and steps can be dragged into order. These buttons move them one place at a time, without dragging.')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: 'Ordering' })).toBeTruthy()
    await userEvent.click(box)
    expect(onMoveButtons).toHaveBeenCalledWith(true)
    rerender(<SettingsView {...props({ onMoveButtons, moveButtons: true })} />)
    expect((screen.getByLabelText('Show move up and down buttons') as HTMLInputElement).checked).toBe(true)
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('Ordering')).toBe(headings.indexOf('AI helper (optional)') - 1)
  })
  it('extras', async () => {
    const p = props()
    const { rerender } = render(<SettingsView {...p}><p>Areas editor</p></SettingsView>)
    const box = screen.getByLabelText('Show areas, priorities and Focus plans') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.queryByText('Areas editor')).toBeNull()
    await userEvent.click(box)
    expect(p.onExtras).toHaveBeenCalledWith(true)
    const row = box.parentElement
    expect(row?.tagName).toBe('DIV')
    expect(row?.className).toBe('check')
    expect(Array.from(row?.children ?? []).map((e) => e.tagName)).toEqual(['INPUT', 'LABEL'])
    expect(row?.nextElementSibling?.tagName).toBe('P')
    expect(row?.nextElementSibling?.textContent).toBe("This also shows a task's size and token boxes in its details, and the Focus plan that is running at the top of the menu.")
    rerender(<SettingsView {...props({ extras: true })}><p>Areas editor</p></SettingsView>)
    expect(screen.getByText('Areas editor')).toBeTruthy()
  })
  it('gaps', () => {
    const { container } = render(<SettingsView {...props({ canUseFolder: true, onUseDrive: vi.fn() })} />)
    expect(Array.from(container.querySelectorAll('div.choices > button')).map((b) => b.textContent)).toEqual(['Keep in this browser', 'Use a folder', 'Use Google Drive'])
    expect(screen.getByLabelText('Your Gemini key').closest('form')?.className).toBe('key-form')
  })
  it('gemini', async () => {
    const p = props()
    render(<SettingsView {...p} />)
    expect(screen.getByText(/^Optional, and safe to ignore/).textContent).toContain('aistudio.google.com')
    expect(screen.getByText(/^Optional, and safe to ignore/).textContent).toContain('A Gemini key lets Planner suggest the steps for a task, using everything in the task, and the rest of its list if you choose. To get a free key')
    const input = screen.getByLabelText('Your Gemini key') as HTMLInputElement
    expect(input.type).toBe('password')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(p.onGeminiKey).not.toHaveBeenCalled()
    await userEvent.type(input, '  test-key-123 ')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(p.onGeminiKey).toHaveBeenCalledWith('test-key-123')
    expect(input.value).toBe('')
    expect(screen.getByRole('status').textContent).toBe('Key saved.')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(screen.getByRole('status').textContent).toBe('Paste your key into the box first.')
  })
  it('gemini-key-form: Planner uses the shared key form, which says where the key is kept and can use it for this visit only', async () => {
    const p = props()
    render(<SettingsView {...p} />)
    expect(screen.getByLabelText('Your Gemini key').getAttribute('aria-describedby')).toBe('gemini-key-where')
    expect(document.getElementById('gemini-key-where')?.textContent).toContain('in a hidden settings file in your own Drive')
    expect(screen.getByText(/^Optional, and safe to ignore/).textContent).not.toContain('The key is kept in this browser')
    await userEvent.click(screen.getByRole('checkbox', { name: 'Keep the key after this visit' }))
    await userEvent.type(screen.getByLabelText('Your Gemini key'), 'visit-key')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(p.onGeminiKey).toHaveBeenCalledWith('visit-key', false)
    expect(screen.getByRole('status').textContent).toBe('Key in use until you close or reload this page. It is not saved.')
  })
  it('remove-key', async () => {
    const p = props({ hasGeminiKey: true })
    const { rerender } = render(<SettingsView {...p} />)
    expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Remove key' }))
    expect(p.onGeminiKey).toHaveBeenCalledWith('')
    rerender(<SettingsView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull()
  })
  it('claude: the Claude section sits after the storage buttons and before Planning extras', () => {
    const { container } = render(<SettingsView {...props()} claude={<p id="claude-slot">Claude here</p>} />)
    const all = [...container.querySelectorAll('div.choices, #claude-slot, h2')]
    const at = (el: Element | null) => all.indexOf(el as Element)
    const extras = screen.getByRole('heading', { level: 2, name: 'Planning extras' })
    expect(at(container.querySelector('div.choices'))).toBeLessThan(at(container.querySelector('#claude-slot')))
    expect(at(container.querySelector('#claude-slot'))).toBeLessThan(at(extras))
  })
  it('layouts', () => {
    const { container, rerender } = render(<SettingsView {...props({ layouts: <p id="layouts-here">Layouts editor</p> })}><p>Areas editor</p></SettingsView>)
    const here = container.querySelector('#layouts-here')
    const gemini = screen.getByRole('heading', { level: 2, name: 'AI helper (optional)' })
    const extras = screen.getByRole('heading', { level: 2, name: 'Planning extras' })
    expect(here?.compareDocumentPosition(gemini)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(extras.compareDocumentPosition(here as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    rerender(<SettingsView {...props({ extras: true, layouts: <p id="layouts-here">Layouts editor</p> })}><p id="areas-here">Areas editor</p></SettingsView>)
    expect(container.querySelector('#areas-here')?.compareDocumentPosition(container.querySelector('#layouts-here') as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })
  it('section-menu: a menu at the top jumps to each section, listing only the sections shown', async () => {
    // "Tidy up the settings page with a menu for different sections"
    const { rerender } = render(<SettingsView {...props()} />)
    const menu = screen.getByRole('navigation', { name: 'Settings sections' })
    const names = () => within(screen.getByRole('navigation', { name: 'Settings sections' })).getAllByRole('button').map((b) => b.textContent)
    expect(names()).toEqual(['Where your tasks are saved', 'Planning extras', 'AI helper'])
    expect(menu.previousElementSibling?.tagName).toBe('H1')
    rerender(<SettingsView {...props({ onMoveButtons: vi.fn(), claude: <section aria-labelledby="claude-copy-title"><h2 id="claude-copy-title">Claude's own copy</h2></section>,
      layouts: <><section aria-labelledby="fields-title"><h2 id="fields-title">Custom fields</h2></section><section aria-labelledby="layouts-title"><h2 id="layouts-title">Task layouts</h2></section></> })} />)
    expect(names()).toEqual(['Where your tasks are saved', "Claude's own copy", 'Planning extras', 'Custom fields', 'Task layouts', 'Ordering', 'AI helper'])
    await userEvent.click(screen.getByRole('button', { name: 'Task layouts' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Task layouts' }))
    await userEvent.click(screen.getByRole('button', { name: 'AI helper' }))
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'AI helper (optional)' }))
  })
  it('jump-to: given jumpTo, the page opens with that section heading focused', () => {
    // "Planner: show a notice outside Settings when Claude has proposed a change"
    render(<SettingsView {...props({ jumpTo: 'proposals-title', proposals: <section aria-labelledby="proposals-title"><h2 id="proposals-title">Proposed changes</h2></section> })} />)
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Proposed changes' }))
  })
  it('sections: every section is its own section element, straight inside the page, with its heading first', () => {
    // "Make settings a consistent ui"
    const { container } = render(<SettingsView {...props({ onMoveButtons: vi.fn() })} />)
    const page = container.querySelector('section.settings-page')
    const sections = Array.from(page?.querySelectorAll(':scope > section') ?? [])
    expect(sections.map((s) => s.firstElementChild?.textContent)).toEqual(['Where your tasks are saved', 'Planning extras', 'Ordering', 'AI helper (optional)'])
    for (const s of sections) expect(s.getAttribute('aria-labelledby')).toBe(s.firstElementChild?.id)
  })
  it('remove-key: removing the Gemini key is styled as a removal, like the other delete buttons', () => {
    render(<SettingsView {...props({ hasGeminiKey: true })} />)
    expect(screen.getByRole('button', { name: 'Remove key' }).className).toBe('danger')
  })
  it('code-links: a Code links section saves the repository, before Ordering, only when onRepo is given', async () => {
    // "Planner: link a task's spec cards and branch"
    const { rerender } = render(<SettingsView {...props({ onMoveButtons: vi.fn() })} />)
    expect(screen.queryByLabelText('Repository')).toBeNull()
    const onRepo = vi.fn(() => true)
    rerender(<SettingsView {...props({ onMoveButtons: vi.fn(), onRepo, repo: 'octo/planner' })} />)
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings.indexOf('Code links')).toBe(headings.indexOf('Ordering') - 1)
    expect(within(screen.getByRole('navigation', { name: 'Settings sections' })).getByRole('button', { name: 'Code links' })).toBeTruthy()
    const box = screen.getByLabelText('Repository') as HTMLInputElement
    expect(box.value).toBe('octo/planner')
    await userEvent.clear(box)
    await userEvent.type(box, 'https://github.com/octo/other{Enter}')
    expect(onRepo).toHaveBeenCalledWith('https://github.com/octo/other')
    expect(screen.getByRole('status').textContent).toBe('Repository saved.')
    await userEvent.clear(box)
    await userEvent.click(screen.getByRole('button', { name: 'Save repository' }))
    expect(onRepo).toHaveBeenLastCalledWith('')
    expect(screen.getByRole('status').textContent).toBe('Repository removed.')
  })
})
