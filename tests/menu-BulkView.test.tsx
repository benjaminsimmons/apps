// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { BulkView, type BulkViewProps } from '../src/menu/BulkView.tsx'
import { sampleData } from './menu-fixtures.ts'

const answer = JSON.stringify([
  { kind: 'renameMeal', meal: 'spag', name: 'Veggie bolognese' },
  { kind: 'deleteMeal', meal: 'fish' },
])
const props = (extra: Partial<BulkViewProps> = {}): BulkViewProps => ({
  data: sampleData(), hasGeminiKey: true, ask: vi.fn(async () => answer), onApply: vi.fn(() => true), onUndo: vi.fn(() => true), canUndo: true, ...extra,
})

describe('menu BulkView', () => {
  it('no-key', () => {
    render(<BulkView {...props({ hasGeminiKey: false })} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Change meals in bulk' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Settings' }).closest('p')?.textContent).toBe('Add a Gemini key in Settings to use this.')
    expect(screen.getByRole('link', { name: 'Settings' }).getAttribute('href')).toBe('#/menu/settings')
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('ask and changes', async () => {
    const p = props()
    render(<BulkView {...p} />)
    expect(screen.getByText(/^Google is sent your request, your food preferences/).className).toBe('hint')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(p.ask).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('What should change?'), 'no meat')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect(String((p.ask as ReturnType<typeof vi.fn>).mock.calls[0][0])).toContain('What they asked for:\nno meat')
    expect(await screen.findByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeTruthy()
    const rename = screen.getByLabelText('Rename "Spaghetti bolognese" to "Veggie bolognese"') as HTMLInputElement
    const del = screen.getByLabelText('Delete the meal "Fish and chips"') as HTMLInputElement
    expect(rename.checked).toBe(true)
    expect(del.checked).toBe(false)
    expect(screen.getByText('Deletions start unticked: tick one to include it.')).toBeTruthy()
    await userEvent.click(del)
    await userEvent.click(screen.getByRole('button', { name: 'Make these changes' }))
    expect(p.onApply).toHaveBeenCalledWith([{ kind: 'renameMeal', meal: 'spag', name: 'Veggie bolognese' }, { kind: 'deleteMeal', meal: 'fish' }])
    expect(screen.getByRole('status').textContent).toBe('Made 2 changes.')
    expect(screen.queryByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    expect(p.onUndo).toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe('Changes undone.')
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull()
  })
  it('nothing, errors and cancel', async () => {
    const { unmount } = render(<BulkView {...props({ ask: async () => '[]' })} />)
    await userEvent.type(screen.getByLabelText('What should change?'), 'tidy')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('status')).textContent).toBe('Gemini found nothing to change.')
    unmount()
    const r = render(<BulkView {...props({ ask: async () => 'no idea' })} />)
    await userEvent.type(screen.getByLabelText('What should change?'), 'tidy')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toBe("Gemini's answer could not be read. Try asking again, in other words.")
    r.unmount()
    const onApply = vi.fn(() => true)
    render(<BulkView {...props({ onApply })} />)
    await userEvent.type(screen.getByLabelText('What should change?'), 'tidy')
    await userEvent.click(screen.getByRole('button', { name: 'Ask Gemini' }))
    await screen.findByRole('heading', { level: 2, name: 'Gemini suggests' })
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('heading', { level: 2, name: 'Gemini suggests' })).toBeNull()
    expect(onApply).not.toHaveBeenCalled()
  })
})
