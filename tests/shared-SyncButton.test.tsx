// @vitest-environment jsdom
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AppNotices, KEPT_HERE } from '../src/AppNotices.tsx'
import { DRIVE_RECONNECT } from '../src/appConfig.ts'
import { SyncButton } from '../src/shared/SyncButton.tsx'
import { SyncLine } from '../src/shared/SyncLine.tsx'
import { TopBar } from '../src/shared/TopBar.tsx'
import { clearSyncStatus, setSyncSignIn, setSyncStatus, type SyncStatus } from '../src/shared/syncStatus.ts'

const status = (extra: Partial<SyncStatus> = {}): SyncStatus => ({ place: 'Google Drive', waiting: false, syncing: false, problem: '', sync: async () => 'Up to date', ...extra })
const set = (extra: Partial<SyncStatus> = {}) => act(() => setSyncStatus(status(extra)))

describe('syncing, as the person sees it', () => {
  afterEach(() => { act(() => clearSyncStatus()); setSyncSignIn(null); vi.restoreAllMocks() })

  it('hidden: no Sync button while the data is kept in this browser only', () => {
    render(<SyncButton />)
    expect(screen.queryByRole('button')).toBeNull()
  })
  it('sync: pressing it syncs and says how it went', async () => {
    const sync = vi.fn(async () => 'Updated')
    set({ sync })
    render(<SyncButton />)
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(sync).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('status').textContent).toBe('Updated')
  })
  it('sign-in: with the sign-in run out it signs in first, but not with no internet', async () => {
    const sync = vi.fn(async () => 'No internet')
    const signIn = vi.fn()
    set({ sync, waiting: true })
    setSyncSignIn(signIn)
    render(<SyncButton />)
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(signIn).toHaveBeenCalledTimes(1)
    expect(sync).not.toHaveBeenCalled()
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await userEvent.click(screen.getByRole('button', { name: 'Sync now' }))
    expect(signIn).toHaveBeenCalledTimes(1)
    expect(sync).toHaveBeenCalledTimes(1)
  })
  it('state: the top bar says Synced, Syncing, Waiting to sync or Not saved', () => {
    const bar = (saveState: 'saved' | 'saving' | 'waiting' | 'failed') => <TopBar brand="Menu" brandHref="#/menu" controls="m" menuOpen={false} onMenu={() => {}} saveState={saveState} />
    const { container, rerender } = render(bar('saved'))
    const says = () => container.querySelector('.save-state')?.textContent
    expect(says()).toBe('Saved')
    set()
    expect(says()).toBe('Synced')
    set({ syncing: true })
    expect(says()).toBe('Syncing…')
    set({ problem: 'offline' })
    expect(says()).toBe('Not connected')
    set({ waiting: true })
    rerender(bar('waiting'))
    expect(says()).toBe('Waiting to sync')
    rerender(bar('failed'))
    expect(says()).toBe('Not saved')
  })
  it('line: says there is no internet, or that changes have not arrived, and nothing when all is well', () => {
    set()
    const { rerender } = render(<SyncLine asked={false} />)
    expect(screen.queryByRole('status')).toBeNull()
    set({ problem: 'offline' })
    expect(screen.getByRole('status').textContent).toContain('No internet connection')
    expect(screen.getByRole('status').textContent).toContain('sync to Google Drive')
    set({ problem: 'unreachable', waiting: true })
    expect(screen.getByRole('status').textContent).toContain('have not reached Google Drive yet')
    set({ problem: 'unreachable' })
    expect(screen.getByRole('status').textContent).toContain('could not reach Google Drive')
    rerender(<SyncLine asked />)
    expect(screen.queryByRole('status')).toBeNull()
  })
  it('notice: the sign-in notice says waiting changes are safe, and steps aside with no internet', () => {
    set({ problem: 'unreachable', waiting: true })
    const none = vi.fn()
    render(<AppNotices reconnect oneDriveReconnect={false} folderAsk={false} notice="" onUseDrive={none} onUseOneDrive={none} onOpenFolder={none} onDismiss={none} />)
    expect(screen.getByRole('alert').querySelector('p')?.textContent).toBe(DRIVE_RECONNECT + KEPT_HERE)
    set({ problem: 'offline', waiting: true })
    expect(screen.queryByRole('alert')).toBeNull()
  })
})
