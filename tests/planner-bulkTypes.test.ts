import { describe, expect, it } from 'vitest'
import { BULK_UNREADABLE, MAX_BULK } from '../src/planner/bulkTypes.ts'

describe('planner bulkTypes', () => {
  it('limits', () => {
    expect(MAX_BULK).toBe(50)
    expect(BULK_UNREADABLE).toBe("Gemini's answer could not be read. Try asking again, in other words.")
  })
})
