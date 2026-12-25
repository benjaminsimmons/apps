// @vitest-environment jsdom
import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAppStore } from '../src/useAppStore.ts'

// No Microsoft client registered yet.
vi.mock('../src/appConfig.ts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../src/appConfig.ts')>()),
  MICROSOFT_CLIENT_ID: '',
}))

describe('useAppStore before OneDrive is set up', () => {
  beforeEach(() => { window.localStorage.clear() })
  it('onedrive: with no Microsoft client, OneDrive is not offered', () => {
    const { result } = renderHook(() => useAppStore(false))
    expect(result.current.onUseOneDrive).toBeNull()
    expect(result.current.oneDriveReconnect).toBe(false)
  })
})
