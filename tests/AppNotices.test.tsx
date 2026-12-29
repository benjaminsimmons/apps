// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppNotices, type AppNoticesProps } from '../src/AppNotices.tsx'
import { DRIVE_RECONNECT, ONEDRIVE_RECONNECT } from '../src/appConfig.ts'
import { FOLDER_REOPEN } from '../src/shared/savedFolder.ts'

const props = (extra: Partial<AppNoticesProps> = {}): AppNoticesProps => ({
  reconnect: false, oneDriveReconnect: false, folderAsk: false, notice: '',
  onUseDrive: vi.fn(), onUseOneDrive: vi.fn(), onOpenFolder: vi.fn(), onDismiss: vi.fn(), ...extra,
})

describe('AppNotices', () => {
  it('quiet: nothing shows when nothing needs doing', () => {
    render(<AppNotices {...props()} />)
    expect(screen.queryByRole('alert')).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('reconnect', async () => {
    const p = props({ reconnect: true })
    render(<AppNotices {...p} />)
    expect(screen.getByRole('alert').textContent).toContain(DRIVE_RECONNECT)
    await userEvent.click(screen.getByRole('button', { name: 'Reconnect Google Drive' }))
    expect(p.onUseDrive).toHaveBeenCalledTimes(1)
  })
  it('onedrive-reconnect', async () => {
    const p = props({ oneDriveReconnect: true })
    const { rerender } = render(<AppNotices {...p} />)
    const alert = screen.getByRole('alert')
    expect(alert.className).toBe('notice')
    expect(alert.querySelector('p')?.textContent).toBe(ONEDRIVE_RECONNECT)
    const button = screen.getByRole('button', { name: 'Reconnect OneDrive' })
    expect(button.getAttribute('type')).toBe('button')
    await userEvent.click(button)
    expect(p.onUseOneDrive).toHaveBeenCalledTimes(1)
    rerender(<AppNotices {...props({ oneDriveReconnect: true, onUseOneDrive: null })} />)
    expect(screen.queryByRole('alert')).toBeNull()
  })
  it('test-banner: the notices come in order, Google Drive, OneDrive, then the folder', () => {
    const { container } = render(<AppNotices {...props({ reconnect: true, oneDriveReconnect: true, folderAsk: true })} />)
    expect(Array.from(container.querySelectorAll('div.notice > p')).map((p) => p.textContent)).toEqual([DRIVE_RECONNECT, ONEDRIVE_RECONNECT, FOLDER_REOPEN])
    expect(container.querySelector('.edition-banner')).toBeNull()
  })
  it('folder', async () => {
    const p = props({ folderAsk: true })
    render(<AppNotices {...p} />)
    expect(screen.getByRole('alert').textContent).toContain(FOLDER_REOPEN)
    await userEvent.click(screen.getByRole('button', { name: 'Open the folder' }))
    expect(p.onOpenFolder).toHaveBeenCalledTimes(1)
  })
  it('notice', async () => {
    const p = props({ notice: 'Something to know.' })
    render(<><AppNotices {...p} /><main id="main" tabIndex={-1} /></>)
    expect(screen.getByRole('status').textContent).toContain('Something to know.')
    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
    expect(p.onDismiss).toHaveBeenCalledTimes(1)
    expect(document.activeElement?.id).toBe('main')
  })
})
