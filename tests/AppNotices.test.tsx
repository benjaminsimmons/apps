// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { AppNotices, type AppNoticesProps } from '../src/AppNotices.tsx'
import { DRIVE_RECONNECT } from '../src/appConfig.ts'
import { FOLDER_REOPEN } from '../src/shared/savedFolder.ts'

const props = (extra: Partial<AppNoticesProps> = {}): AppNoticesProps => ({
  reconnect: false, folderAsk: false, notice: '', onUseDrive: vi.fn(), onOpenFolder: vi.fn(), onDismiss: vi.fn(), ...extra,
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
