import { describe, expect, it } from 'vitest'
import { bulkPrompt } from '../src/planner/bulkPrompt.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner bulkPrompt', () => {
  it('prompt: it holds the request, the day, and the live lists and tasks with every field, notes too', () => {
    const p = bulkPrompt(' tidy up ', sampleData([sampleTask('m', 'shop', { title: 'Milk', notes: 'Full cream' }), sampleTask('x', 'shop', { title: 'Gone', deleted: true })]), '2027-03-02')
    expect(p).toContain('Today is 2027-03-02.')
    expect(p).toContain('Their request: tidy up\n')
    expect(p).toContain('{"id":"shop","name":"Shopping","area":null}')
    expect(p).toContain('"title":"Milk"')
    expect(p).toContain('"notes":"Full cream"')
    expect(p).not.toContain('Gone')
  })
})
