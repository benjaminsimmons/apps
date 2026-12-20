import { describe, expect, it } from 'vitest'
import { bulkPrompt } from '../src/planner/bulkPrompt.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

describe('planner bulkPrompt', () => {
  it('prompt: it holds the request, the day, the live lists and tasks, and never a task\'s notes', () => {
    const p = bulkPrompt(' tidy up ', sampleData([sampleTask('m', 'shop', { title: 'Milk', notes: 'Full cream' }), sampleTask('x', 'shop', { title: 'Gone', deleted: true })]), '2027-03-02')
    expect(p).toContain('Today is 2027-03-02.')
    expect(p).toContain('Their request: tidy up\n')
    expect(p).toContain('{"id":"shop","name":"Shopping"}')
    expect(p).toContain('"title":"Milk"')
    expect(p).not.toContain('Full cream')
    expect(p).not.toContain('Gone')
  })
})
