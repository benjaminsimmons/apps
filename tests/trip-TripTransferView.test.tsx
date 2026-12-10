// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CLAUDE_PROMPT, TripTransferView, type TripTransferViewProps } from '../src/trip/TripTransferView.tsx'
import { IMPORT_EXAMPLE } from '../src/trip/importFile.ts'
import { claudeUrl } from '../src/shared/askClaude.ts'

const props = (extra: Partial<TripTransferViewProps> = {}): TripTransferViewProps => ({
  onExport: vi.fn(), onRestore: vi.fn(() => 2), onImport: vi.fn(() => ({ tripId: 'x', count: 3 })), ...extra,
})
const status = () => screen.getByRole('status').textContent
const pick = async (name = 'trip-backup.json', text = '{"version":1}') => {
  await userEvent.upload(screen.getByLabelText('Choose a backup file'), new File([text], name, { type: 'application/json' }))
}
afterEach(() => { Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true }) })

describe('TripTransferView', () => {
  it('heading', () => {
    render(<TripTransferView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Import and export' }).id).toBe('view-title')
  })
  it('backup', async () => {
    const p = props()
    render(<TripTransferView {...p} />)
    expect(screen.getByText(/^Download a copy of every trip/)).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'Download backup' }))
    expect(p.onExport).toHaveBeenCalledTimes(1)
  })
  it('restore-pick', async () => {
    const p = props()
    render(<TripTransferView {...p} />)
    const input = screen.getByLabelText('Choose a backup file') as HTMLInputElement
    expect(input.getAttribute('accept')).toBe('.json,application/json')
    await pick()
    await screen.findByText('Restore the trips in trip-backup.json?')
    expect(p.onRestore).not.toHaveBeenCalled()
    expect(input.value).toBe('')
  })
  it('restore-confirm', async () => {
    const p = props()
    const { container } = render(<TripTransferView {...p} />)
    await pick()
    await screen.findByRole('button', { name: 'Restore backup' })
    expect(container.querySelector('div.confirm')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cancel' }).className).toBe('secondary')
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(p.onRestore).not.toHaveBeenCalled()
    expect(container.querySelector('div.confirm')).toBeNull()
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(p.onRestore).toHaveBeenCalledWith('{"version":1}')
    expect(status()).toBe('Backup restored: 2 trips.')
    expect(container.querySelector('div.confirm')).toBeNull()
  })
  it('restore-one', async () => {
    render(<TripTransferView {...props({ onRestore: vi.fn(() => 1) })} />)
    await pick()
    await userEvent.click(await screen.findByRole('button', { name: 'Restore backup' }))
    expect(status()).toBe('Backup restored: 1 trip.')
  })
  it('import', async () => {
    const p = props()
    const { rerender } = render(<TripTransferView {...p} />)
    const box = screen.getByLabelText('Paste to import') as HTMLTextAreaElement
    await userEvent.click(box)
    await userEvent.paste('{"trip":{}}')
    await userEvent.click(screen.getByRole('button', { name: 'Import trip' }))
    expect(p.onImport).toHaveBeenCalledWith('{"trip":{}}')
    expect(box.value).toBe('')
    expect(status()).toBe('Trip imported with 3 bookings.')
    rerender(<TripTransferView {...props({ onImport: vi.fn(() => null) })} />)
    await userEvent.click(box)
    await userEvent.paste('junk')
    await userEvent.click(screen.getByRole('button', { name: 'Import trip' }))
    expect(box.value).toBe('junk')
  })
  it('format', () => {
    const { container } = render(<TripTransferView {...props()} />)
    expect(container.querySelector('details > summary')?.textContent).toBe('The import format')
    expect(container.querySelector('details pre')?.textContent).toBe(IMPORT_EXAMPLE)
  })
  it('ask-claude', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<TripTransferView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt for Claude' }))
    expect(writeText).toHaveBeenCalledWith(CLAUDE_PROMPT)
    await waitFor(() => expect(status()).toBe('Prompt copied. Paste it into Claude.'))
    const link = screen.getByRole('link', { name: 'Open Claude' })
    expect(link.getAttribute('href')).toBe(claudeUrl(CLAUDE_PROMPT))
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noreferrer')
  })
  it('ask-claude-failed', async () => {
    render(<TripTransferView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt for Claude' }))
    await waitFor(() => expect(status()).toBe('Copying did not work. Use Open Claude instead.'))
  })
  it('prompt', () => {
    const lines = CLAUDE_PROMPT.split('\n')
    expect(lines[0]).toBe('Search my email for the booking confirmations for one trip: flights, places to stay, trains, car hire and tickets.')
    expect(CLAUDE_PROMPT).toContain(IMPORT_EXAMPLE)
    expect(lines.at(-1)).toBe('Use type flight, stay, train, car, activity or other. Write dates as YYYY-MM-DD and times as HH:MM in 24-hour time. Set booked to false for anything not booked yet.')
  })
  it('one-status', async () => {
    const writeText = vi.fn(async () => undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    render(<TripTransferView {...props()} />)
    await userEvent.click(screen.getByRole('button', { name: 'Copy prompt for Claude' }))
    await waitFor(() => expect(status()).toBe('Prompt copied. Paste it into Claude.'))
    await userEvent.click(screen.getByLabelText('Paste to import'))
    await userEvent.paste('{}')
    await userEvent.click(screen.getByRole('button', { name: 'Import trip' }))
    expect(screen.getAllByRole('status')).toHaveLength(1)
    expect(status()).toBe('Trip imported with 3 bookings.')
  })
})
