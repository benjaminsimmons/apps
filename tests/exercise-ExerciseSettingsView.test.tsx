// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ExerciseSettingsView, type ExerciseSettingsViewProps } from '../src/exercise/ExerciseSettingsView.tsx'

const props = (extra: Partial<ExerciseSettingsViewProps> = {}): ExerciseSettingsViewProps => ({
  storeLabel: 'This browser', canUseFolder: true, onUseBrowser: vi.fn(), onUseFolder: vi.fn(), onUseDrive: vi.fn(),
  hasGeminiKey: false, onGeminiKey: vi.fn(), ...extra,
})

describe('ExerciseSettingsView', () => {
  it('heading', () => {
    render(<ExerciseSettingsView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Settings' }).id).toBe('view-title')
  })
  it('storage', async () => {
    const p = props()
    const { container, rerender } = render(<ExerciseSettingsView {...p} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Where your exercise plans are saved' })).toBeTruthy()
    expect(container.querySelector('strong')?.textContent).toBe('This browser')
    expect(screen.getByText('In use now').closest('li')?.textContent).toMatch(/^This browser/)
    await userEvent.click(screen.getByRole('button', { name: 'Use a folder' }))
    await userEvent.click(screen.getByRole('button', { name: 'Use Google Drive' }))
    rerender(<ExerciseSettingsView {...p} storeLabel="Google Drive" />)
    await userEvent.click(screen.getByRole('button', { name: 'Keep in this browser' }))
    expect(p.onUseBrowser).toHaveBeenCalled()
    expect(p.onUseFolder).toHaveBeenCalled()
    expect(p.onUseDrive).toHaveBeenCalled()
    rerender(<ExerciseSettingsView {...props({ canUseFolder: false, onUseDrive: null })} />)
    expect(screen.queryByRole('button', { name: 'Use a folder' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Use Google Drive' })).toBeNull()
  })
  it('gemini', async () => {
    const p = props()
    render(<ExerciseSettingsView {...p} />)
    expect(screen.getByText(/draft a plan, or change one, write how to do an exercise, or suggest new exercises, from what you write/)).toBeTruthy()
    expect(screen.getByText(/the names of your exercise types with what each counts, and the plan you ask it to change\.$/)).toBeTruthy()
    const input = screen.getByLabelText('Your Gemini key') as HTMLInputElement
    expect(input.type).toBe('password')
    expect(input.id).toBe('exercise-gemini-key')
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
    const { rerender } = render(<ExerciseSettingsView {...p} />)
    expect(screen.getByText('A key is saved in this browser, and in your Google Drive when you use it.')).toBeTruthy()
    const remove = screen.getByRole('button', { name: 'Remove key' })
    expect(remove.className).toBe('secondary')
    await userEvent.click(remove)
    expect(p.onGeminiKey).toHaveBeenCalledWith('')
    rerender(<ExerciseSettingsView {...props()} />)
    expect(screen.queryByRole('button', { name: 'Remove key' })).toBeNull()
  })
})
