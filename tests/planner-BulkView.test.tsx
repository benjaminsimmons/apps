// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BulkView, type BulkViewProps } from '../src/planner/BulkView.tsx'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const data = () => sampleData([sampleTask('m', 'shop', { title: 'Milk' }), sampleTask('b', 'shop', { title: 'Bread' })])
const answer = JSON.stringify([
  { kind: 'renameList', list: 'shop', name: 'Groceries' },
  { kind: 'deleteTask', task: 'b' },
  { kind: 'moveTask', task: 'm', list: 'tasks' },
])
const props = (extra: Partial<BulkViewProps> = {}): BulkViewProps => ({
  data: data(), today: '2027-03-02', hasGeminiKey: true, ask: vi.fn(async () => answer),
  onApply: vi.fn(() => true), onUndo: vi.fn(() => true), canUndo: true, ...extra,
})
const askFor = async (text: string) => {
  await userEvent.type(screen.getByLabelText('What should change?'), text)
  await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
}

describe('BulkView', () => {
  it('heading', () => {
    render(<BulkView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Change in bulk' }).id).toBe('view-title')
    expect(screen.getByText(/^Ask for a change across your lists in plain words/).textContent).toBe(
      'Ask for a change across your lists in plain words, such as "merge the Old list into Home" or "delete every done task older than a month". Gemini suggests the changes, and nothing changes until you approve them. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it. Gemini can also propose a change to a setting, a task layout or a saved search, which then waits in Settings until you accept it.')
  })
  it('no-key', () => {
    render(<BulkView {...props({ hasGeminiKey: false })} />)
    expect(screen.getByRole('link', { name: 'Settings' }).closest('p')?.textContent).toBe('Add a Gemini key in Settings to use this.')
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('href')).toBe('#/planner/settings')
    expect(screen.queryByLabelText('What should change?')).toBeNull()
  })
  it('ask', async () => {
    const p = props()
    const { container } = render(<BulkView {...p} />)
    expect(container.querySelector('form.bulk-ask textarea#bulk-request')).not.toBeNull()
    expect(container.querySelector('form.bulk-ask + p.hint')?.textContent).toBe(
      "Google is sent your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, and your settings, task layouts and saved searches. Attachment folders are not sent.")
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(p.ask).not.toHaveBeenCalled()
    await askFor('tidy my shopping')
    expect(p.ask).toHaveBeenCalledTimes(1)
    expect(vi.mocked(p.ask).mock.calls[0][0]).toContain('Their request: tidy my shopping')
  })
  it('asking', async () => {
    let finish: (s: string) => void = () => undefined
    const p = props({ ask: vi.fn(() => new Promise<string>((r) => { finish = r })) })
    render(<BulkView {...p} />)
    await askFor('tidy')
    const button = screen.getByRole('button', { name: 'Asking Gemini…' }) as HTMLButtonElement
    expect(button.disabled).toBe(true)
    finish('[]')
    await waitFor(() => expect(screen.getByRole('button', { name: 'Ask Gemini' })).toBeTruthy())
  })
  it('error', async () => {
    const p = props({ ask: vi.fn(async () => { throw new Error('Gemini is busy, or your free allowance is used up. Try again later.') }) })
    render(<BulkView {...p} />)
    await askFor('tidy')
    expect((await screen.findByRole('alert')).textContent).toBe('Gemini is busy, or your free allowance is used up. Try again later.')
    expect((screen.getByLabelText('What should change?') as HTMLTextAreaElement).value).toBe('tidy')
  })
  it('error-unreadable', async () => {
    render(<BulkView {...props({ ask: vi.fn(async () => 'I cannot do that.') })} />)
    await askFor('tidy')
    expect((await screen.findByRole('alert')).textContent).toBe("Gemini's answer could not be read. Try asking again, in other words.")
  })
  it('review', async () => {
    const { container } = render(<BulkView {...props()} />)
    await askFor('tidy')
    expect(await screen.findByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeTruthy()
    const items = Array.from(container.querySelectorAll('ul.bulk-actions > li'))
    expect(items.map((li) => li.querySelector('label')?.textContent)).toEqual([
      'Rename the list "Shopping" to "Groceries"', 'Delete the task "Bread"', 'Move "Milk" to "Tasks"'])
    expect(items.map((li) => (li.querySelector('input[type="checkbox"]') as HTMLInputElement).checked)).toEqual([true, false, true])
    expect(items[1].querySelector('input')?.id).toBe('bulk-1')
    expect(items[1].querySelector('label')?.getAttribute('for')).toBe('bulk-1')
    expect(container.querySelector('p.hint + ul.bulk-actions')).not.toBeNull()
    expect(screen.getByText('Deletions start unticked: tick one to include it.')).toBeTruthy()
    const make = screen.getByRole('button', { name: 'Make these changes' }) as HTMLButtonElement
    expect(make.closest('div.bulk-buttons')).not.toBeNull()
    await userEvent.click(screen.getByLabelText('Rename the list "Shopping" to "Groceries"'))
    await userEvent.click(screen.getByLabelText('Move "Milk" to "Tasks"'))
    expect(make.disabled).toBe(true)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeNull()
  })
  it('none', async () => {
    render(<BulkView {...props({ ask: vi.fn(async () => '[]') })} />)
    await askFor('tidy')
    expect((await screen.findByRole('status')).textContent).toBe('Gemini found nothing to change.')
    expect(screen.queryByText('Deletions start unticked: tick one to include it.')).toBeNull()
  })
  it('apply', async () => {
    const p = props()
    render(<BulkView {...p} />)
    await askFor('tidy')
    await userEvent.click(await screen.findByLabelText('Delete the task "Bread"'))
    await userEvent.click(screen.getByRole('button', { name: 'Make these changes' }))
    expect(p.onApply).toHaveBeenCalledWith([
      { kind: 'renameList', list: 'shop', name: 'Groceries' }, { kind: 'deleteTask', task: 'b' }, { kind: 'moveTask', task: 'm', list: 'tasks' }])
    expect(screen.getByRole('status').textContent).toBe('Made 3 changes.')
    expect(screen.queryByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeNull()
    expect((screen.getByLabelText('What should change?') as HTMLTextAreaElement).value).toBe('')
  })
  it('apply-propose: a proposal is counted apart, as waiting in Settings', async () => {
    // "Allow Gemini to alter settings"
    const ask = vi.fn(async () => JSON.stringify([{ kind: 'addList', name: 'Garden' }, { kind: 'propose', change: { kind: 'setting', setting: 'extras', value: true } }]))
    render(<BulkView {...props({ ask })} />)
    await askFor('add a garden list and the extras')
    expect(await screen.findByLabelText('Propose, to accept in Settings: Turn the planning extras on.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Make these changes' }))
    expect(screen.getByRole('status').textContent).toBe('Made 1 change. Proposed 1 change, which waits in Settings under Proposed changes until you press Accept.')
  })
  it('apply-one', async () => {
    render(<BulkView {...props({ ask: vi.fn(async () => JSON.stringify([{ kind: 'addList', name: 'Garden' }])) })} />)
    await askFor('add a garden list')
    await userEvent.click(await screen.findByRole('button', { name: 'Make these changes' }))
    expect(screen.getByRole('status').textContent).toBe('Made 1 change.')
  })
  it('apply-fails', async () => {
    render(<BulkView {...props({ onApply: vi.fn(() => false) })} />)
    await askFor('tidy')
    await userEvent.click(await screen.findByRole('button', { name: 'Make these changes' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeTruthy()
  })
  it('undo', async () => {
    const p = props()
    const { rerender } = render(<BulkView {...p} />)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    await askFor('tidy')
    await userEvent.click(await screen.findByRole('button', { name: 'Make these changes' }))
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(p.onUndo).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe('Changes undone.')
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
    rerender(<BulkView {...p} canUndo={false} />)
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })
})
