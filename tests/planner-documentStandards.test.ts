import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { checkDocument, STANDARDS, wrongWithDocument } from '../src/planner/documentStandards.ts'
import { DOCUMENT_TYPES } from '../src/planner/workShape.ts'

const WALK = '## What to open\nPlanner.\n## What to do\n1. Press Add.\n## What you should see:\n- A task.'

describe('planner documentStandards ("Planner: document standards checked before a document is offered")', () => {
  it('same: every kind of document has a standard, the same one the build queue checks', () => {
    expect(STANDARDS).toEqual(JSON.parse(readFileSync('spec/document-standards.json', 'utf8')))
    expect(Object.keys(STANDARDS).sort()).toEqual([...DOCUMENT_TYPES].sort())
  })
  it('kept: a document with its headings and within its words is offered', () => {
    expect(wrongWithDocument('walkthrough', WALK)).toBe('')
    expect(() => { checkDocument('walkthrough', WALK) }).not.toThrow()
  })
  it('refused: each thing wrong is named, so it can be put right', () => {
    expect(wrongWithDocument('walkthrough', WALK.replace('## What to do', 'What to do') + ' word'.repeat(300)))
      .toMatch(/^it has no heading "What to do"; it has 3\d\d words, and at most 300 are allowed$/)
    expect(() => { checkDocument('cards', 'Do it.\n## Done when\n- x') }).toThrow('This brief cannot be handed in yet: it does not start with "# Brief".')
    expect(wrongWithDocument('plan', '')).toBe('it has no heading "What will be done"')
  })
  it('tests: the tests a brief gives do not count towards its page', () => {
    const brief = '# Brief: x\n\n## Done when\n- x\n'
    expect(wrongWithDocument('cards', brief + '\n### File: tests/a.test.ts\n' + 'word '.repeat(2000))).toBe('')
    expect(wrongWithDocument('cards', brief + 'word '.repeat(2000))).toContain('words')
  })
})
