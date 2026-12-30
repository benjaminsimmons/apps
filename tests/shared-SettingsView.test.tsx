// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { GEMINI_KEY_PAGE } from '../src/shared/GeminiSetup.tsx'
import { SettingsView, type SettingsViewProps } from '../src/shared/SettingsView.tsx'

const AI_HELP = 'A made-up sentence about what the sample helper does.'

const props = (extra: Partial<SettingsViewProps> = {}): SettingsViewProps => ({
  storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(),
  hasGeminiKey: false, onGeminiKey: vi.fn(), things: 'widgets', aiHelp: AI_HELP, aiSent: 'A made-up sentence about what is sent.', keyInputId: 'sample-gemini-key', ...extra,
})

describe('shared SettingsView', () => {
  it('heading', () => {
    const { container } = render(<SettingsView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' }).id).toBe('view-title')
    expect(container.querySelector('section')?.getAttribute('aria-labelledby')).toBe('view-title')
  })
  it('storage', async () => {
    const p = props()
    const { container, rerender } = render(<SettingsView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Where your widgets are saved' })).toBeTruthy()
    expect(container.querySelector('strong')?.textContent).toBe('This browser')
    expect(screen.getByText('In use now').closest('li')?.textContent).toMatch(/^This browser/)
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    rerender(<SettingsView {...p} storeLabel="Google Drive" />)
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    expect(p.onUseBrowser).toHaveBeenCalled()
    expect(p.onUseFolder).toHaveBeenCalled()
    expect(p.onUseDrive).toHaveBeenCalled()
    rerender(<SettingsView {...props({ canUseFolder: false, onUseDrive: null })} />)
    expect(screen.queryByRole('button', { name: 'Use a folder' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
  })
  it('gemini', async () => {
    const p = props()
    render(<SettingsView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'AI helper (optional)' })).toBeTruthy()
    expect(screen.getByText('You do not need this: everything else works without it. ' + AI_HELP).tagName).toBe('P')
    expect(screen.getByText('A made-up sentence about what is sent.')).toBeTruthy()
    const link = screen.getByRole('link', { name: 'Google AI Studio' })
    expect(link.getAttribute('href')).toBe(GEMINI_KEY_PAGE)
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.closest('ol')?.querySelectorAll('li')).toHaveLength(3)
    const input = screen.getByLabelText('Your Gemini key') as HTMLInputElement
    expect(input.type).toBe('password')
    expect(input.id).toBe('sample-gemini-key')
    expect(input.getAttribute('autocomplete')).toBe('off')
    expect(input.closest('form')?.className).toBe('key-form')
    expect(input.value).toBe('')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(p.onGeminiKey).not.toHaveBeenCalled()
    expect(screen.getByRole('status').textContent).toBe('Paste your key into the box first.')
    await userEvent.type(input, '  test-key-123 ')
    await userEvent.click(screen.getByRole('button', { name: 'Save key' }))
    expect(p.onGeminiKey).toHaveBeenCalledWith('test-key-123')
    expect(input.value).toBe('')
    expect(screen.getByRole('status').textContent).toBe('Key saved.')
  })
  it('remove-key', async () => {
    const p = props({ hasGeminiKey: true })
    const { rerender } = render(<SettingsView {...p} />)
    expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
    const remove = screen.getByRole('button', { name: 'Remove key' })
    expect(remove.className).toBe('secondary')
    expect(remove.getAttribute('type')).toBe('button')
    await userEvent.click(remove)
    expect(p.onGeminiKey).toHaveBeenCalledWith('')
    rerender(<SettingsView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull()
  })
})
