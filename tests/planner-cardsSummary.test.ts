import { describe, expect, it } from 'vitest'
import { cardLine, cardsSummary, cardText, documentFiles, savedDataText, sizeText } from '../src/planner/cardsSummary.ts'
import { cardsBody, cardsDocument, sampleCard, TEST_LINE, thingCard, typesCard } from './planner-cards-fixtures.ts'

const workTypesCard = sampleCard('planner-workTypes', 'src/planner/workTypes.ts', 'Work types.', ['a'])

describe('planner cardsSummary ("Planner: the cards approval page leads with a short summary, with the full cards folded away")', () => {
  it('files: the document\'s files are read as the runner reads them', () => {
    expect(documentFiles(cardsBody)).toEqual([
      { path: 'spec/cards/planner-types.md', text: typesCard },
      { path: 'tests/planner-types.test.ts', text: TEST_LINE },
      { path: 'spec/cards/planner-Thing.md', text: thingCard },
    ])
    expect(documentFiles('#### File: spec/cards/a.md\nno fence here\n  ## File: tests/a.test.ts  \n\n````\nx\ny')).toEqual([{ path: 'tests/a.test.ts', text: 'x\ny' }])
  })
  it('card-line: a card gives its file, its purpose\'s first sentence and how many rules it has', () => {
    expect(cardLine('planner-types', typesCard)).toEqual({ name: 'planner-types', file: 'src/planner/types.ts', purpose: 'The saved data\'s shapes.', rules: 1 })
    expect(cardLine('planner-Thing', thingCard)).toEqual({ name: 'planner-Thing', file: 'src/planner/Thing.tsx', purpose: 'Shows the thing.', rules: 2 })
    expect(cardLine('y', sampleCard('y', 'src/y.ts', 'Shows the thing', []))).toMatchObject({ purpose: 'Shows the thing.', rules: 0 })
    expect(cardLine('x', 'Nothing here')).toEqual({ name: 'x', file: '', purpose: 'No purpose given.', rules: 0 })
  })
  it('summary: cards and test files are counted apart, and other paths are left out', () => {
    expect(cardsSummary(cardsBody)).toEqual({
      cards: [
        { name: 'planner-types', file: 'src/planner/types.ts', purpose: 'The saved data\'s shapes.', rules: 1 },
        { name: 'planner-Thing', file: 'src/planner/Thing.tsx', purpose: 'Shows the thing.', rules: 2 },
      ],
      testFiles: ['tests/planner-types.test.ts'],
      savedData: ['planner-types'],
      olderFilesOpen: true,
      lines: cardsBody.split('\n').length,
    })
    const other = cardsSummary(cardsDocument([['src/planner/x.ts', 'code'], ['spec/cards/planner-Thing.md', thingCard], ['e2e/x.spec.ts', 'e2e']]))
    expect([other.cards.map((c) => c.name), other.testFiles]).toEqual([['planner-Thing'], ['e2e/x.spec.ts']])
  })
  it('saved-data: a types card changes the saved data, and only such a card can say older files still open', () => {
    const none = cardsSummary(cardsDocument([['spec/cards/planner-Thing.md', thingCard]]))
    expect(savedDataText(none)).toBe('The saved data does not change: no card changes a types file.')
    expect(savedDataText(cardsSummary(cardsBody))).toBe('The saved data changes, in planner-types. The cards say older files still open.')
    const unsaid = cardsSummary(cardsDocument([['spec/cards/planner-workTypes.md', workTypesCard], ['spec/cards/planner-Thing.md', thingCard.replace('Nothing.', 'Older files still open.')]]))
    expect(unsaid.olderFilesOpen).toBe(false)
    expect(savedDataText(unsaid)).toBe('The saved data changes, in planner-workTypes. No card says older files still open: check before approving.')
    const both = cardsSummary(cardsDocument([['spec/cards/planner-types.md', typesCard], ['spec/cards/planner-workTypes.md', workTypesCard]]))
    expect(savedDataText(both)).toBe('The saved data changes, in planner-types, planner-workTypes. The cards say older files still open.')
  })
  it('wording: one line per card, and the size of the whole document', () => {
    expect(cardText({ name: 'planner-Thing', file: 'src/planner/Thing.tsx', purpose: 'Shows the thing.', rules: 2 })).toBe('planner-Thing: Shows the thing. (src/planner/Thing.tsx, 2 rules)')
    expect(cardText({ name: 'x', file: '', purpose: 'No purpose given.', rules: 1 })).toBe('x: No purpose given. (no file named, 1 rule)')
    const s = cardsSummary(cardsBody)
    expect(sizeText({ ...s, lines: 2512 })).toBe('2 cards and 1 test file; the full text is 2,512 lines.')
    expect(sizeText({ ...s, cards: s.cards.slice(0, 1), testFiles: [], lines: 1 })).toBe('1 card and 0 test files; the full text is 1 line.')
  })
})
