import { afterEach, describe, expect, it, vi } from 'vitest'
import { appVersion, versionText } from '../src/shared/version.ts'

const at = (y: number, m: number, d: number, h: number, min: number): string => new Date(y, m, d, h, min).toISOString()

describe('version', () => {
  afterEach(() => { vi.unstubAllEnvs() })
  it('text', () => {
    expect(versionText('412 (abc1234)', at(2026, 11, 12, 20, 40))).toBe('Version 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm')
    expect(versionText('7 (0f0f0f0)', at(2027, 0, 4, 9, 5))).toBe('Version 7 (0f0f0f0), deployed Mon 4 Jan 2027 at 9:05 am')
    expect(versionText('7 (0f0f0f0)', at(2027, 0, 3, 0, 0))).toBe('Version 7 (0f0f0f0), deployed Sun 3 Jan 2027 at 12:00 am')
    expect(versionText('7 (0f0f0f0)', at(2027, 6, 3, 12, 30))).toBe('Version 7 (0f0f0f0), deployed Sat 3 Jul 2027 at 12:30 pm')
  })
  it('no-time', () => {
    expect(versionText('412 (abc1234)', '')).toBe('Version 412 (abc1234)')
    expect(versionText('412 (abc1234)', 'not a time')).toBe('Version 412 (abc1234)')
  })
  it('local', () => {
    expect(versionText('', at(2026, 11, 12, 20, 40))).toBe("Version: this computer's own copy")
    expect(versionText('', '')).toBe("Version: this computer's own copy")
  })
  it('env', () => {
    expect(appVersion()).toBe("Version: this computer's own copy")
    vi.stubEnv('VITE_APP_VERSION', '412 (abc1234)')
    vi.stubEnv('VITE_BUILT_AT', at(2026, 11, 12, 20, 40))
    expect(appVersion()).toBe('Version 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm')
    vi.stubEnv('VITE_BUILT_AT', '')
    expect(appVersion()).toBe('Version 412 (abc1234)')
  })
})
