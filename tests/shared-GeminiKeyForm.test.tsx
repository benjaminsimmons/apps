// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GeminiKeyForm, KEY_WHERE } from '../src/shared/GeminiKeyForm.tsx'

describe('GeminiKeyForm', () => {
  it('warning: before saving, the form says where the key will be kept, with a tick box to keep it', () => {
    render(<GeminiKeyForm hasGeminiKey={false} onGeminiKey={vi.fn()} keyInputId="k-id" />)
    expect(KEY_WHERE).toBe('If you keep it, the key is saved on this device and, while you use Google Drive, in your own Drive, so your other devices have it too. Anyone who can open this browser can use it. If you do not keep it, it is forgotten when you close or reload this page, or go to another app.')
    const where = screen.getByText(KEY_WHERE)
    const input = screen.getByLabelText('Your Gemini key')
    expect(input.getAttribute('aria-describedby')).toBe('k-id-where')
    expect(where.id).toBe('k-id-where')
    const keep = screen.getByRole('checkbox', { name: 'Keep the key after this visit' }) as HTMLInputElement
    expect(keep.checked).toBe(true)
    // The warning and the tick box come before the Save button.
    const save = screen.getByRole('button', { name: 'Save key' })
    expect(where.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(keep.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
  it('keep: ticked, the key is saved as before', async () => {
    const onGeminiKey = vi.fn()
    render(<GeminiKeyForm hasGeminiKey={false} onGeminiKey={onGeminiKey} keyInputId="k-id" />)
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(screen.getByRole('status').textContent).toBe('Paste your key into the box first.')
    await userEvent.type(screen.getByLabelText('Your Gemini key'), ' abc ')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(onGeminiKey).toHaveBeenCalledWith('abc')
    expect(screen.getByRole('status').textContent).toBe('Key saved.')
  })
  it('visit-only: unticked, the key is used for this visit only and the page says so', async () => {
    const onGeminiKey = vi.fn()
    const { rerender } = render(<GeminiKeyForm hasGeminiKey={false} onGeminiKey={onGeminiKey} keyInputId="k-id" />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Keep the key after this visit' }))
    await userEvent.type(screen.getByLabelText('Your Gemini key'), 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(onGeminiKey).toHaveBeenCalledWith('abc', false)
    expect(screen.getByRole('status').textContent).toBe('Key in use until you close or reload this page, or go to another app. It is not saved.')
    rerender(<GeminiKeyForm hasGeminiKey onGeminiKey={onGeminiKey} keyInputId="k-id" />)
    expect(screen.getByText('A key is in use for this visit only.')).toBeTruthy()
    expect(screen.queryByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeNull()
  })
  it('remove', async () => {
    const onGeminiKey = vi.fn()
    render(<GeminiKeyForm hasGeminiKey onGeminiKey={onGeminiKey} keyInputId="k-id" />)
    expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Remove key' }))
    expect(onGeminiKey).toHaveBeenCalledWith('')
  })
})

describe('GeminiKeyForm remove-class', () => {
  it('remove-class: the Remove key button is secondary unless the page gives its own class', () => {
    const { unmount } = render(<GeminiKeyForm hasGeminiKey onGeminiKey={() => {}} keyInputId="k" />)
    expect(screen.getByRole('button', { name: 'Remove key' }).className).toBe('secondary')
    unmount()
    render(<GeminiKeyForm hasGeminiKey onGeminiKey={() => {}} keyInputId="k" removeClassName="danger" />)
    expect(screen.getByRole('button', { name: 'Remove key' }).className).toBe('danger')
  })
})
