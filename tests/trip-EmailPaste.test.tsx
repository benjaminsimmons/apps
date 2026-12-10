// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { EmailPaste, FILLED_TEXT, NO_KEY_TEXT, PASTE_FIRST } from '../src/trip/EmailPaste.tsx'
import type { BookingInput } from '../src/trip/bookings.ts'

const EMAIL = 'Your flight to Lisbon, ref ABC123, departs 22 Jan at 07:40.'

describe('EmailPaste', () => {
  it('details', () => {
    const { container } = render(<EmailPaste readEmail={null} onFill={vi.fn()} />)
    expect(container.querySelector('details.email-paste > summary')?.textContent).toBe('Fill in from an email')
  })
  it('box', () => {
    render(<EmailPaste readEmail={null} onFill={vi.fn()} />)
    const box = screen.getByLabelText('Booking confirmation email')
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.id).toBe('booking-email')
  })
  it('no-key', () => {
    render(<EmailPaste readEmail={null} onFill={vi.fn()} />)
    expect(screen.getByText(NO_KEY_TEXT).tagName).toBe('P')
    expect(screen.queryByRole('button')).toBeNull()
    expect(NO_KEY_TEXT).toBe('To fill this in from an email, add your own Gemini key in Settings. Without a key, type the details in the form below.')
  })
  it('read', async () => {
    let finish: (v: Partial<BookingInput>) => void = () => undefined
    const readEmail = vi.fn(() => new Promise<Partial<BookingInput>>((resolve) => { finish = resolve }))
    const onFill = vi.fn()
    render(<EmailPaste readEmail={readEmail} onFill={onFill} />)
    const button = screen.getByRole('button', { name: 'Read the email' })
    expect(button.className).toBe('secondary')
    await userEvent.click(button)
    expect(screen.getByRole('status').textContent).toBe(PASTE_FIRST)
    expect(readEmail).not.toHaveBeenCalled()
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), EMAIL)
    await userEvent.click(button)
    expect(readEmail).toHaveBeenCalledWith(EMAIL)
    expect(screen.getByRole('button', { name: 'Reading…' }).hasAttribute('disabled')).toBe(true)
    finish({ title: 'Flight to Lisbon', ref: 'ABC123' })
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(FILLED_TEXT))
    expect(onFill).toHaveBeenCalledWith({ title: 'Flight to Lisbon', ref: 'ABC123' })
    expect(screen.getByRole('button', { name: 'Read the email' }).hasAttribute('disabled')).toBe(false)
  })
  it('read-failed', async () => {
    const onFill = vi.fn()
    render(<EmailPaste readEmail={() => Promise.reject(new Error('Could not reach Gemini.'))} onFill={onFill} />)
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), EMAIL)
    await userEvent.click(screen.getByRole('button', { name: 'Read the email' }))
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe('Could not reach Gemini.'))
    expect(onFill).not.toHaveBeenCalled()
  })
  it('status', async () => {
    render(<EmailPaste readEmail={vi.fn(async (): Promise<Partial<BookingInput>> => ({}))} onFill={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Read the email' }))
    expect(screen.getByRole('status').textContent).toBe(PASTE_FIRST)
    await userEvent.type(screen.getByLabelText('Booking confirmation email'), 'a')
    expect(screen.queryByRole('status')).toBeNull()
  })
})
