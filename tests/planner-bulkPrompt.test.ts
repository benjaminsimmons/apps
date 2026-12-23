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
  it('propose: it holds the settings, task layouts and saved searches, and how to propose a change to one', () => {
    // "Allow Gemini to alter settings"
    const d = sampleData()
    d.settings = { extras: true, repo: 'me/app', layouts: [{ id: 'bug', name: 'Bug', fields: ['notes'] }] }
    d.searches = [{ id: 's1', name: 'Soon', done: 'open', groups: [], updatedAt: '2027-01-01T00:00:00.000Z' }]
    const p = bulkPrompt('x', d, '2027-03-02')
    expect(p).toContain('Their settings, as JSON: {"extras":true,"moveButtons":false,"repo":"me/app"}')
    expect(p).toContain('{"id":"bug","name":"Bug","fields":["notes"]}')
    expect(p).toContain('{"id":"s1","name":"Soon","done":"open","groups":[]}')
    expect(p).toContain('{"kind":"propose","why":"<one sentence>","change":')
    expect(p).toContain('Settings, task layouts and saved searches cannot be changed directly')
  })
  it('waiting ("Planner: bulk set Waiting for you from search results"): the editTask line names waiting, a task shows what waits, and a line says what it means', () => {
    const p = bulkPrompt('x', sampleData([sampleTask('m', 'shop', { title: 'Milk', waiting: 'plan' })]), '2027-03-02')
    expect(p).toContain('"doneWhen":"<text>","waiting":"<plan, build or null>","priority":')
    expect(p).toContain('"waiting":"plan"')
    expect(p).toContain('Steps cannot be changed here. The waiting field says what waits for the person: "plan" a plan to approve, "build" a build to check, or null for nothing.\n')
  })
})
