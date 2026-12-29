// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { SettingsView, type SettingsViewProps } from '../src/shared/SettingsView.tsx'

const AI_HELP = 'A made-up sentence about what the sample helper does.'

const props = (extra: Partial<SettingsViewProps> = {}): SettingsViewProps => ({
  storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(),
  hasGeminiKey: false, onGeminiKey: vi.fn(), things: 'widgets', aiHelp: AI_HELP, keyInputId: 'sample-gemini-key', ...extra,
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
    expect(screen.getByText('This browser keeps widgets on this device only. A folder you choose can be inside OneDrive, Dropbox or Google Drive for desktop, so your widgets sync to your other computers. The folder is remembered, so you choose it once. If the browser needs your OK to open it again, press Open the folder in the notice at the top. Google Drive keeps them in your own Drive, so your phone and your computers share them. With a folder or Google Drive, each device also keeps its own copy, so the app works with no internet and syncs when it is back. This choice is for all the apps.')).toBeTruthy()
    expect(container.querySelectorAll('div.choices > button')).toHaveLength(3)
    for (const b of Array.from(container.querySelectorAll('div.choices > button'))) expect(b.getAttribute('type')).toBe('button')
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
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
    expect(screen.getByText(AI_HELP).tagName).toBe('P')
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
