import { afterEach, describe, expect, it, vi } from 'vitest'
import { appVersion, versionText, whenText } from '../src/shared/version.ts'

const at = (y: number, m: number, d: number, h: number, min: number): string => new Date(y, m, d, h, min).toISOString()
const parts = ['Menu planner 1.1.0', 'Platform 1.5.0']

describe('version', () => {
  afterEach(() => { vi.unstubAllEnvs() })
  it('when', () => {
    expect(whenText(at(2026, 11, 12, 20, 40))).toBe('Sat 12 Dec 2026 at 8:40 pm')
    expect(whenText(at(2027, 0, 4, 9, 5))).toBe('Mon 4 Jan 2027 at 9:05 am')
    expect(whenText(at(2027, 0, 3, 0, 0))).toBe('Sun 3 Jan 2027 at 12:00 am')
    expect(whenText(at(2027, 6, 3, 12, 30))).toBe('Sat 3 Jul 2027 at 12:30 pm')
    expect(whenText('')).toBe('')
    expect(whenText('not a time')).toBe('')
  })
  it('text', () => {
    expect(versionText(parts, '525 (2ecaa48)', at(2026, 11, 13, 9, 1))).toBe('Menu planner 1.1.0 · Platform 1.5.0 · build 525 (2ecaa48), deployed Sun 13 Dec 2026 at 9:01 am')
    expect(versionText(['Platform 1.5.0'], '525 (2ecaa48)', '')).toBe('Platform 1.5.0 · build 525 (2ecaa48)')
    expect(versionText([], '7 (0f0f0f0)', 'not a time')).toBe('build 7 (0f0f0f0)')
  })
  it('local', () => {
    expect(versionText(parts, '', at(2026, 11, 12, 20, 40))).toBe("Menu planner 1.1.0 · Platform 1.5.0 · this computer's own copy")
    expect(versionText([], '', '')).toBe("this computer's own copy")
  })
  it('env', () => {
    expect(appVersion(['Platform 1.5.0'])).toBe("Platform 1.5.0 · this computer's own copy")
    vi.stubEnv('VITE_APP_VERSION', '412 (abc1234)')
    vi.stubEnv('VITE_BUILT_AT', at(2026, 11, 12, 20, 40))
    expect(appVersion(['Platform 1.5.0'])).toBe('Platform 1.5.0 · build 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm')
    vi.stubEnv('VITE_BUILT_AT', '')
    expect(appVersion([])).toBe('build 412 (abc1234)')
  })
})
