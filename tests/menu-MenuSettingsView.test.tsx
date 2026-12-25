// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { MenuSettingsView, type MenuSettingsViewProps } from '../src/menu/MenuSettingsView.tsx'

const props = (extra: Partial<MenuSettingsViewProps> = {}): MenuSettingsViewProps => ({
  storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(),
  hasGeminiKey: false, onGeminiKey: vi.fn(), ...extra,
})

describe('MenuSettingsView', () => {
  it('heading', () => {
    render(<MenuSettingsView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' }).id).toBe('view-title')
  })
  it('storage', async () => {
    const p = props()
    const { container, rerender } = render(<MenuSettingsView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Where your meals are saved' })).toBeTruthy()
    expect(container.querySelector('strong')?.textContent).toBe('This browser')
    expect(screen.getByText(/^This browser keeps meals on this device only\./)).toBeTruthy()
    expect(screen.getByText(/This choice is for all the apps\.$/)).toBeTruthy()
    expect(container.querySelectorAll('div.choices > button')).toHaveLength(3)
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    expect(p.onUseBrowser).toHaveBeenCalled()
    expect(p.onUseFolder).toHaveBeenCalled()
    expect(p.onUseDrive).toHaveBeenCalled()
    rerender(<MenuSettingsView {...props({ canUseFolder: false, onUseDrive: null })} />)
    expect(screen.queryByRole('button', { name: 'Use a folder' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
  })
  it('gemini', async () => {
    const p = props()
    render(<MenuSettingsView {...p} />)
    expect(screen.getByText(/suggest meals with their ingredients, write a meal's recipe, read best-before dates it could not make out by itself, and read a messy receipt, when you ask it to/)).toBeTruthy()
    expect(screen.getByText(/It is sent only to Google, with what you write or ask it to read, the names of your meals, shops and this week's food, a meal's ingredients when it writes its recipe, every meal with its ingredients and recipe when you change meals in bulk, your food preferences, and today's date\.$/)).toBeTruthy()
    const input = screen.getByLabelText('Your Gemini key') as HTMLInputElement
    expect(input.type).toBe('password')
    expect(input.id).toBe('menu-gemini-key')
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
    const { rerender } = render(<MenuSettingsView {...p} />)
    expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
    const remove = screen.getByRole('button', { name: 'Remove key' })
    expect(remove.className).toBe('secondary')
    await userEvent.click(remove)
    expect(p.onGeminiKey).toHaveBeenCalledWith('')
    rerender(<MenuSettingsView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull()
  })
})
