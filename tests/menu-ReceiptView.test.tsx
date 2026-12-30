// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReceiptView, type ReceiptViewProps } from '../src/menu/ReceiptView.tsx'
import type { ReceiptRow } from '../src/menu/receipt.ts'

const rowsFor = (items: string[]): ReceiptRow[] => items.map((name) => ({ name, use: { kind: 'extra', aisle: 'other' } }))
const props = (extra: Partial<ReceiptViewProps> = {}): ReceiptViewProps => ({
  shops: ['ALDI', 'Coles'], toBuy: [{ key: 'broccoli', name: 'Broccoli' }], hasGeminiKey: false,
  ask: vi.fn(async () => '{"shop": "Coles", "items": ["Bread", "Eggs"]}'), rowsFor, onSave: vi.fn(() => ({ ticked: 1, added: 2 })), ...extra,
})
const paste = async (text: string) => {
  await userEvent.click(screen.getByLabelText('Receipt text'))
  await userEvent.paste(text)
}

describe('ReceiptView', () => {
  it('heading', () => {
    render(<ReceiptView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Scan a receipt' }).id).toBe('view-title')
    expect(screen.getByText(/^After shopping, paste the text of your receipt, or read a photo of it with your own Gemini key\./).className).toBe('subtitle')
    const box = screen.getByLabelText('Receipt text')
    expect(box.getAttribute('aria-describedby')).toBe('receipt-hint')
    expect(screen.getByText(/^On a phone, open a photo of the receipt, select its text and copy it/).id).toBe('receipt-hint')
  })
  it('no-key', () => {
    render(<ReceiptView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Read the text with Gemini' })).toBeNull()
    expect(screen.getByText('With your own Gemini key in Settings, Gemini can read a photo of the receipt, or messy text.')).toBeTruthy()
    expect(screen.queryByLabelText('Photo of the receipt')).toBeNull()
  })
  it('read-with-code', async () => {
    render(<ReceiptView {...props()} />)
    await paste('COLES\nBREAD 4.00\nTOTAL 4.00')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text' }))
    expect((screen.getByLabelText('Shop') as HTMLInputElement).value).toBe('Coles')
    expect((screen.getByLabelText('Line 1') as HTMLInputElement).value).toBe('Bread')
    expect(screen.queryByLabelText('Line 2')).toBeNull()
  })
  it('read-refused', async () => {
    render(<ReceiptView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Read the text' }))
    expect(screen.getByRole('alert').textContent).toBe("Paste the receipt's text first.")
  })
  it('gemini', async () => {
    const p = props({ hasGeminiKey: true })
    render(<ReceiptView {...p} />)
    expect(screen.getByText('Sends only the receipt\'s text and your shop names to Google.').id).toBe('receipt-gemini-hint')
    await paste('smudged receipt')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text with Gemini' }))
    await waitFor(() => expect((screen.getByLabelText('Line 2') as HTMLInputElement).value).toBe('Eggs'))
    expect(p.ask).toHaveBeenCalledWith(expect.stringContaining('The receipt:\nsmudged receipt'))
    expect((screen.getByLabelText('Shop') as HTMLInputElement).value).toBe('Coles')
  })
  it('photo: shown first, sent only when the button is pressed, then checked line by line', async () => {
    const p = props({ hasGeminiKey: true, openPhoto: async () => 'data:image/jpeg;base64,AAAA' })
    render(<ReceiptView {...p} />)
    await userEvent.upload(screen.getByLabelText('Photo of the receipt'), new File(['x'], 'r.jpg', { type: 'image/jpeg' }))
    expect(await screen.findByRole('img', { name: 'The receipt you chose' })).toBeTruthy()
    expect(p.ask).not.toHaveBeenCalled()
    await userEvent.click(screen.getByRole('button', { name: 'Read the photo with Gemini' }))
    expect((await screen.findByLabelText('Line 2') as HTMLInputElement).value).toBe('Eggs')
    expect(p.ask).toHaveBeenCalledExactlyOnceWith(expect.stringMatching(/^The picture is a photo of a supermarket receipt\./), [{ mimeType: 'image/jpeg', data: 'AAAA' }])
  })
  it('photo-problems: a file that is no picture, and a photo with nothing in it, say so', async () => {
    const openPhoto = vi.fn().mockRejectedValueOnce(new Error('Not a picture.')).mockResolvedValue('data:image/png;base64,AAAA')
    render(<ReceiptView {...props({ hasGeminiKey: true, openPhoto, ask: vi.fn(async () => '{"items": []}') })} />)
    const choose = () => userEvent.upload(screen.getByLabelText('Photo of the receipt'), new File(['x'], 'r.png', { type: 'image/png' }))
    await choose()
    expect((await screen.findByRole('alert')).textContent).toBe('Not a picture.')
    await choose()
    await userEvent.click(await screen.findByRole('button', { name: 'Read the photo with Gemini' }))
    expect((await screen.findByRole('alert')).textContent).toMatch(/^Gemini found no items in that photo\./)
  })
  it('gemini-nothing-and-error', async () => {
    const p = props({ hasGeminiKey: true, ask: vi.fn(async () => 'no idea') })
    const { unmount } = render(<ReceiptView {...p} />)
    await paste('smudged')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text with Gemini' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Gemini found no items in that. Check the text, or press "Read the text".'))
    unmount()
    render(<ReceiptView {...props({ hasGeminiKey: true, ask: vi.fn(async () => { throw new Error('Gemini is busy.') }) })} />)
    await paste('smudged')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text with Gemini' }))
    await waitFor(() => expect(screen.getByRole('alert').textContent).toBe('Gemini is busy.'))
  })
  it('gemini-empty', async () => {
    const p = props({ hasGeminiKey: true })
    render(<ReceiptView {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Read the text with Gemini' }))
    expect(screen.getByRole('alert').textContent).toBe("Paste the receipt's text first.")
    expect(p.ask).not.toHaveBeenCalled()
  })
  it('save', async () => {
    const p = props()
    render(<ReceiptView {...p} />)
    await paste('Bread 4.00\nEggs 6.00')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save these' }))
    expect(p.onSave).toHaveBeenCalledWith([{ name: 'Bread', use: { kind: 'extra', aisle: 'other' } }, { name: 'Eggs', use: { kind: 'extra', aisle: 'other' } }], '')
    expect(screen.getByRole('status').textContent).toBe('Saved. Ticked off the shopping list: 1. New extra items: 2.')
    expect(screen.queryByRole('heading', { name: 'Check what was read' })).toBeNull()
    expect((screen.getByLabelText('Receipt text') as HTMLTextAreaElement).value).toBe('')
  })
  it('save-failed', async () => {
    render(<ReceiptView {...props({ onSave: vi.fn(() => null) })} />)
    await paste('Bread 4.00')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text' }))
    await userEvent.click(screen.getByRole('button', { name: 'Save these' }))
    expect(screen.getByRole('heading', { name: 'Check what was read' })).toBeTruthy()
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('start-again', async () => {
    render(<ReceiptView {...props()} />)
    await paste('Bread 4.00')
    await userEvent.click(screen.getByRole('button', { name: 'Read the text' }))
    await userEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(screen.queryByRole('heading', { name: 'Check what was read' })).toBeNull()
    expect((screen.getByLabelText('Receipt text') as HTMLTextAreaElement).value).toBe('Bread 4.00')
  })
})
