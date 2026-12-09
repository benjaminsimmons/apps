import { describe, expect, it, vi } from 'vitest'
import { newId } from '../src/shared/ids.ts'

describe('ids', () => {
  it('uses-random-uuid', () => {
    const spy = vi.spyOn(crypto, 'randomUUID').mockReturnValue('3b241101-e2bb-4255-8caf-4136c566a962')
    expect(newId()).toBe('3b241101-e2bb-4255-8caf-4136c566a962')
    spy.mockRestore()
  })
  it('unique', () => {
    expect(new Set(Array.from({ length: 1000 }, newId)).size).toBe(1000)
  })
})
