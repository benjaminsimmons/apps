// @vitest-environment jsdom
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { App } from '../src/App.tsx'
import { DRIVE_RENEWING, DRIVE_SIGN_IN_FAILED, nav } from '../src/appConfig.ts'
import { ACCOUNT_ITEM, RENEWAL_ITEM } from '../src/shared/driveRenewal.ts'
import { saveSignIn, SIGN_IN_ITEM, STORAGE_ITEM } from '../src/shared/driveSignIn.ts'
import { setUnkept } from '../src/shared/syncStatus.ts'
import { RENEWAL_WAIT_MS, useDriveRenewal } from '../src/useDriveRenewal.ts'
import { renderHook } from '@testing-library/react'

const set = (item: string, value: string) => window.localStorage.setItem('apps:' + item, value)
const get = (item: string) => window.localStorage.getItem('apps:' + item)
const button = () => screen.queryByRole('button', { name: 'Reconnect Google Drive' })

describe('useDriveRenewal', () => {
  const replace = vi.spyOn(nav, 'replace')
  const to = vi.spyOn(nav, 'to')
  beforeEach(() => {
    replace.mockReset(); to.mockReset()
    window.localStorage.clear()
    window.location.hash = '#/trip/settings'
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('no network in tests') }))
    set(STORAGE_ITEM, 'drive'); set(ACCOUNT_ITEM, 'me@example.com')
    saveSignIn(window.localStorage, 'apps:', 'old', Date.now() - 1000)
  })
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); setUnkept(null) })

  it('open: goes to Google and back to the same page, with no button to press', () => {
    render(<App />)
    expect(replace).toHaveBeenCalledTimes(1)
    const url = new URL(replace.mock.calls[0][0])
    expect([url.searchParams.get('prompt'), url.searchParams.get('login_hint'), url.searchParams.get('state')]).toEqual(['none', 'me@example.com', '#/trip/settings'])
    expect(screen.getByText(DRIVE_RENEWING)).toBeTruthy()
    expect(button()).toBeNull()
  })
  it('back: a renewed sign-in connects Drive and nothing is asked', () => {
    set(RENEWAL_ITEM, 'asked')
    window.location.hash = '#access_token=new&token_type=Bearer&expires_in=3599&state=%23%2Ftrip%2Fsettings'
    render(<App />)
    expect(window.location.hash).toBe('#/trip/settings')
    expect(get(SIGN_IN_ITEM)).toContain('new')
    expect(get(RENEWAL_ITEM)).toBeNull()
    expect(button()).toBeNull()
    expect(replace).not.toHaveBeenCalled()
  })
  it('refused: the button shows, without the failed notice, and opening again does not try again', async () => {
    set(RENEWAL_ITEM, 'asked')
    window.location.hash = '#error=interaction_required&state=%23%2Ftrip%2Fsettings'
    const first = render(<App />)
    expect(button()).toBeTruthy()
    expect(screen.queryByText(DRIVE_SIGN_IN_FAILED)).toBeNull()
    first.unmount()
    render(<App />)
    expect(button()).toBeTruthy()
    expect(replace).not.toHaveBeenCalled()
    await userEvent.click(button() as HTMLElement)
    expect(new URL(to.mock.calls[0][0]).searchParams.get('prompt')).toBeNull()
    expect(get(ACCOUNT_ITEM)).toBeNull()
  })
  it('offline: stays, and asks as before', () => {
    const online = vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false)
    render(<App />)
    expect(replace).not.toHaveBeenCalled()
    online.mockRestore()
  })
  it('stuck: the button shows when the page has not left', () => {
    vi.useFakeTimers()
    render(<App />)
    act(() => { vi.advanceTimersByTime(RENEWAL_WAIT_MS) })
    expect(button()).toBeTruthy()
  })
  it('in use: renews at a quiet moment, but never with a change not kept, or with no copy on this device', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useDriveRenewal(true, () => undefined))
    const page = () => act(() => { window.dispatchEvent(new Event('hashchange')); vi.advanceTimersByTime(1000) })
    page()
    expect(replace).not.toHaveBeenCalled()
    vi.stubGlobal('indexedDB', {})
    setUnkept(() => true); page()
    expect(replace).not.toHaveBeenCalled()
    setUnkept(() => false); page()
    expect(replace).toHaveBeenCalledTimes(1)
    expect(result.current).toBe(true)
  })
  it('another tab: one that has renewed it tells this one', () => {
    vi.useFakeTimers()
    const signedIn = vi.fn()
    renderHook(() => useDriveRenewal(true, signedIn))
    saveSignIn(window.localStorage, 'apps:', 'new', Date.now() + 3_600_000)
    act(() => { window.dispatchEvent(new Event('hashchange')); vi.advanceTimersByTime(1000) })
    expect(signedIn).toHaveBeenCalled()
  })
  it('account: the address Google gives is kept, and goes when Drive is no longer used', async () => {
    window.localStorage.removeItem('apps:' + ACCOUNT_ITEM)
    saveSignIn(window.localStorage, 'apps:', 'good', Date.now() + 3_600_000)
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({ ok: true, status: 200, text: async () => '', json: async () => (url.includes('/about') ? { user: { emailAddress: 'me@example.com' } } : { files: [] }) })))
    render(<App />)
    await waitFor(() => expect(get(ACCOUNT_ITEM)).toBe('me@example.com'))
    await userEvent.click(await screen.findByRole('button', { name: 'Keep in this browser' }))
    expect(get(ACCOUNT_ITEM)).toBeNull()
  })
})
