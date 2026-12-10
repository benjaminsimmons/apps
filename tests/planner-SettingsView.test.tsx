// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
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
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder on this computer' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    expect(p.onUseBrowser).toHaveBeenCalled()
    expect(p.onUseFolder).toHaveBeenCalled()
    expect(p.onUseDrive).toHaveBeenCalled()
    rerender(<SettingsView {...props({ canUseFolder: false })} />)
    expect(screen.queryByRole('button', { name: 'Use a folder on this computer' })).toBeNull()
    rerender(<SettingsView {...({ ...props(), onUseDrive: null } as unknown as SettingsViewProps)} />)
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
    expect(screen.getByText(/Google Drive for desktop, so your tasks sync to your other computers\.$/)).toBeTruthy()
  })
  it('extras', async () => {
    const p = props()
    const { rerender } = render(<SettingsView {...p}><p>Areas editor</p></SettingsView>)
    const box = screen.getByLabelText('Show areas, priorities and Focus plans') as HTMLInputElement
    expect(box.checked).toBe(false)
    expect(screen.queryByText('Areas editor')).toBeNull()
    await userEvent.click(box)
    expect(p.onExtras).toHaveBeenCalledWith(true)
    rerender(<SettingsView {...props({ extras: true })}><p>Areas editor</p></SettingsView>)
    expect(screen.getByText('Areas editor')).toBeTruthy()
  })
  it('gemini', async () => {
    const p = props()
    render(<SettingsView {...p} />)
    expect(screen.getByText(/^Optional, and safe to ignore/).textContent).toContain('aistudio.google.com')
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
  it('remove-key', async () => {
    const p = props({ hasGeminiKey: true })
    const { rerender } = render(<SettingsView {...p} />)
    expect(screen.getByText('A key is saved in this browser.')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Remove key' }))
    expect(p.onGeminiKey).toHaveBeenCalledWith('')
    rerender(<SettingsView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull()
  })
})
