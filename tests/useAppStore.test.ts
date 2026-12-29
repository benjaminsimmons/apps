// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DRIVE_SIGN_IN_FAILED, nav } from '../src/appConfig.ts'
import { STORAGE_ITEM } from '../src/shared/driveSignIn.ts'
import { useAppStore } from '../src/useAppStore.ts'

describe('useAppStore', () => {
  beforeEach(() => { window.localStorage.clear() })
  it('browser: with no choice made, the apps save in this browser and nothing is shared', () => {
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.store.kind).toBe('browser')
    expect(result.current.sharing).toBeNull()
    expect(result.current).toMatchObject({ reconnect: false, folderAsk: false, notice: '' })
  })
  it('drive: a sign-in that has run out asks to reconnect, and choosing this browser leaves Drive', () => {
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.store.kind).toBe('drive')
    expect(Object.keys(result.current.sharing ?? {})).toEqual(['planner', 'menu', 'exercise', 'trip', 'retirement'])
    expect(result.current.reconnect).toBe(true)
    act(() => result.current.onUseBrowser())
    expect(result.current.store.kind).toBe('browser')
    expect(result.current.reconnect).toBe(false)
    expect(window.localStorage.getItem('apps:' + STORAGE_ITEM)).toBeNull()
  })
  it('left: reading the Drive just left, to copy finished work from it, does not ask to reconnect', async () => {
    window.localStorage.setItem('apps:' + STORAGE_ITEM, 'drive')
    const { result } = renderHook(() => useAppStore(false))
    const old = result.current.store
    act(() => result.current.onUseBrowser())
    await act(async () => { await old.read('planner.json').catch(() => undefined) })
    expect(result.current.reconnect).toBe(false)
  })
  it('failed: a failed sign-in says so until it is dismissed, and changes nothing else', () => {
    const { result } = renderHook(() => useAppStore(true))
    expect(result.current.notice).toBe(DRIVE_SIGN_IN_FAILED)
    expect(result.current.store.kind).toBe('browser')
    act(() => result.current.clearNotice())
    expect(result.current.notice).toBe('')
  })
  it('sign-in: choosing Drive leaves for Google', () => {
    const to = vi.spyOn(nav, 'to').mockImplementation(() => undefined)
    const { result } = renderHook(() => useAppStore(false))
    act(() => result.current.onUseDrive())
    expect(to.mock.lastCall?.[0]).toMatch(/^https:\/\/accounts\.google\.com\//)
    to.mockRestore()
  })
})
