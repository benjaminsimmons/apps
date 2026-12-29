import { describe, it, expect } from 'vitest'
import { briefCases, documentName, isBrief } from '../src/planner/briefSummary.ts'
import { cardsBody } from './planner-cards-fixtures.ts'
import type { WorkDocument } from '../src/planner/workTypes.ts'

const brief = (doneWhen: string, after = ''): string =>
  ['# Brief: a made-up change', '', '## Why', 'Because.', '', '## Done when', doneWhen, after].join('\n')
const doc = (type: WorkDocument['type'], body: string): WorkDocument =>
  ({ type, round: 1, by: 'claude', body } as WorkDocument)

describe('isBrief', () => {
  it('knows a brief by its first line only', () => {
    expect(isBrief('# Brief: x')).toBe(true)
    expect(isBrief('\n  # Brief: x')).toBe(true)
    expect(isBrief('# Cards')).toBe(false)
    expect(isBrief('')).toBe(false)
    expect(isBrief(cardsBody + '\n# Brief: later')).toBe(false)
  })
})

describe('briefCases', () => {
  it('counts every bullet under Done when, indented or not, up to the next heading', () => {
    expect(briefCases(brief('- one\n* two\n  - three\nnot a case', '## Notes\n- not counted'))).toEqual(['one', 'two', 'three'])
  })
  it('does not count bullets inside the tests the brief gives', () => {
    expect(briefCases(brief('- one', '### File: tests/x.test.ts\n````\n## Done when\n- inside\n````'))).toEqual(['one'])
  })
  it('reads only the text before the first file, even when Done when comes after it', () => {
    expect(briefCases('# Brief: x\n\n### File: tests/x.test.ts\n````\nit()\n````\n\n## Done when\n- after the file')).toEqual([])
  })
  it('takes the heading only as a line of its own, and a bullet only with text after it', () => {
    expect(briefCases('# Brief: x\n\n## Done when  \n- one\n- \n-two')).toEqual(['one'])
    expect(briefCases('# Brief: x\n\n  ## Done when\n- one')).toEqual([])
    expect(briefCases('# Brief: x\n\n## Done when, roughly\n- one')).toEqual([])
  })
  it('gives none with no heading or no bullet', () => {
    expect(briefCases('# Brief: x\n\n## Why\n- not a case')).toEqual([])
    expect(briefCases(brief('Nothing listed.'))).toEqual([])
  })
})

describe('documentName', () => {
  it('calls a brief a Brief and leaves every other name as it is', () => {
    expect(documentName(doc('cards', brief('- one')))).toBe('Brief')
    expect(documentName(doc('cards', cardsBody))).toBe('Cards')
    expect(documentName(doc('plan', '# Brief: x'))).toBe('Plan')
    expect(documentName(doc('build review', 'x'))).toBe('Build review')
  })
})
