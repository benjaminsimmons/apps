import { afterEach, describe, expect, it, vi } from 'vitest'
import { EDITION, TEST_LABEL, editionFrom } from '../src/shared/edition.ts'

describe('edition', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.resetModules() })
  it('main', () => {
    expect(editionFrom({})).toEqual({ test: false, prefix: 'apps:', label: '' })
    expect(editionFrom({ VITE_EDITION: 'Test' })).toEqual({ test: false, prefix: 'apps:', label: '' })
  })
  it('test', () => {
    expect(editionFrom({ VITE_EDITION: 'test' })).toEqual({ test: true, prefix: 'apps-test:', label: 'Test version' })
    expect(TEST_LABEL).toBe('Test version')
  })
  it('this-build', async () => {
    expect(EDITION).toEqual({ test: false, prefix: 'apps:', label: '' })
    vi.stubEnv('VITE_EDITION', 'test')
    vi.resetModules()
    const fresh = await import('../src/shared/edition.ts')
    expect(fresh.EDITION.prefix).toBe('apps-test:')
  })
})
