// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nav, ONEDRIVE_SIGN_IN_FAILED } from '../src/appConfig.ts'
import { STORAGE_ITEM, saveSignIn } from '../src/shared/driveSignIn.ts'
import { MICROSOFT_SIGN_IN, ONEDRIVE_SIGN_IN_ITEM, SIGN_IN_FOR_ITEM } from '../src/shared/oneDriveSignIn.ts'
import { GRAPH_APP_FOLDER } from '../src/shared/oneDriveStore.ts'
import { useAppStore } from '../src/useAppStore.ts'

// A made-up Microsoft client, so Use OneDrive is offered. Nothing here reaches Microsoft.
vi.mock('../src/appConfig.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/appConfig.ts')>()),
  MICROSOFT_CLIENT_ID: 'made-up-client',
}))

type Sent = { url: string; method: string; auth: string; body: string }

describe('useAppStore with OneDrive', () => {
  beforeEach(() => { window.localStorage.clear(); window.location.hash = '' })
  afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks() })

  it('onedrive-store: OneDrive chosen with no sign-in asks to reconnect, and choosing this browser leaves it', () => {
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'onedrive')
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.store.kind).toBe('onedrive')
    expect(result.current.store.label).toBe('OneDrive')
    expect(result.current).toMatchObject({ oneDriveReconnect: true, reconnect: false, menuSharing: null, attachments: null })
    act(() => result.current.onUseBrowser())
    expect(result.current.store.kind).toBe('browser')
    expect(result.current.oneDriveReconnect).toBe(false)
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBeNull()
  })
  it('tokens: a saved OneDrive sign-in needs no reconnect', () => {
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'onedrive')
    saveSignIn(window.localStorage, 'apps:', 'fake-ms', Date.now() + 3_600_000, ONEDRIVE_SIGN_IN_ITEM)
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.oneDriveReconnect).toBe(false)
  })
  it('onedrive-store: the first read copies what this browser kept into OneDrive', async () => {
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'onedrive')
    saveSignIn(window.localStorage, 'apps:', 'fake-ms', Date.now() + 3_600_000, ONEDRIVE_SIGN_IN_ITEM)
    window.localStorage.setItem('apps:trip.json', '{"trips":[]}')
    const sent: Sent[] = []
    vi.stubGlobal('fetch', vi.fn(async (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string }) => {
      sent.push({ url, method: init?.method ?? 'GET', auth: init?.headers?.Authorization ?? '', body: init?.body ?? '' })
      const status = (init?.method ?? 'GET') === 'PUT' ? 201 : 404
      return { ok: status < 400, status, json: async (): Promise<unknown> => ({}), text: async (): Promise<string> => '' }
    }))
    const { result } = renderHook(() => useAppStore(false))
    expect(await result.current.store.read('trip.json')).toBe('{"trips":[]}')
    expect(sent[0]).toMatchObject({ url: GRAPH_APP_FOLDER + 'trip.json', method: 'GET', auth: 'Bearer fake-ms' })
    expect(sent).toContainEqual({ url: GRAPH_APP_FOLDER + 'trip.json:/content', method: 'PUT', auth: 'Bearer fake-ms', body: '{"trips":[]}' })
  })
  it('onedrive: choosing OneDrive notes the service and leaves for Microsoft; choosing Drive notes Google', () => {
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.onUseOneDrive).not.toBeNull()
    act(() => result.current.onUseOneDrive?.())
    expect(to.mock.lastCall?.[0]).toMatch(new RegExp('^' + MICROSOFT_SIGN_IN.replace(/[.?/]/g, '\\$&') + '\\?client_id=made-up-client&'))
    expect(to.mock.lastCall?.[0]).toContain('state=%23%2F')
    expect(window.localStorage.getItem('apps:' + SIGN_IN_FOR_ITEM)).toBe('onedrive')
    act(() => result.current.onUseDrive())
    expect(to.mock.lastCall?.[0]).toMatch(/^https:\/\/accounts\.google\.com\//)
    expect(window.localStorage.getItem('apps:' + SIGN_IN_FOR_ITEM)).toBe('drive')
  })
  it('sign-in-failed: a failed OneDrive sign-in says so and changes nothing else', () => {
    const { result } = renderHook(() => useAppStore(true, 'onedrive'))
    expect(result.current.notice).toBe(ONEDRIVE_SIGN_IN_FAILED)
    expect(result.current.store.kind).toBe('browser')
  })
})
