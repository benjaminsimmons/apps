import { describe, expect, it } from 'vitest'
import { documentBlocks, inlineParts } from '../src/planner/documentBlocks.ts'
import { cardsBody } from './planner-cards-fixtures.ts'

describe('planner documentBlocks ("Planner: build reviews open as a short, structured page")', () => {
  it('blocks: headings, paragraphs and lists keep their line numbers, and blank lines are left out', () => {
    expect(documentBlocks('# Title\n\nText here.\n- One\n  - Inside\n\n1. First\n2. Second')).toEqual([
      { kind: 'heading', line: 1, level: 1, text: 'Title' },
      { kind: 'text', line: 3, text: 'Text here.' },
      { kind: 'list', ordered: false, items: [{ line: 4, text: 'One', depth: 0 }, { line: 5, text: 'Inside', depth: 1 }] },
      { kind: 'list', ordered: true, items: [{ line: 7, text: 'First', depth: 0, number: 1 }, { line: 8, text: 'Second', depth: 0, number: 2 }] },
    ])
  })
  it('table: a header over a divider makes a table, and a | in backticks or after a backslash stays in its cell', () => {
    expect(documentBlocks('| Check | Result |\n|---|:--|\n| `a | b` | x \\| y |\nAfter')).toEqual([
      { kind: 'table', head: ['Check', 'Result'], rows: [{ line: 3, cells: ['`a | b`', 'x | y'] }] },
      { kind: 'text', line: 4, text: 'After' },
    ])
    expect(documentBlocks('a | b')).toEqual([{ kind: 'text', line: 1, text: 'a | b' }])
  })
  it('code: a fence is code, and one never closed runs to the end', () => {
    expect(documentBlocks('```ts\n# not a heading\n```\nText')).toEqual([{ kind: 'code', lines: [{ line: 2, text: '# not a heading' }] }, { kind: 'text', line: 4, text: 'Text' }])
    expect(documentBlocks('```\nx')).toEqual([{ kind: 'code', lines: [{ line: 2, text: 'x' }] }])
  })
  it('cards: a card given between four backticks is laid out, and a test file is code', () => {
    const blocks = documentBlocks(cardsBody)
    expect(blocks.filter((b) => b.kind === 'heading' && b.text === 'Purpose')).toHaveLength(2)
    expect(blocks.filter((b) => b.kind === 'code').map((b) => b.lines.map((l) => l.text))).toContainEqual(["it('field', () => undefined)"])
    expect(JSON.stringify(blocks)).not.toContain('````')
  })
  it('inline: bold, code and web links are read; other text, and a link that is not to a web page, stays as written', () => {
    expect(inlineParts('A **bold** `x|y` [site](https://a.b/c) [no](javascript:alert(1)) <b>raw</b>')).toEqual([
      { kind: 'plain', text: 'A ' }, { kind: 'bold', text: 'bold' }, { kind: 'plain', text: ' ' }, { kind: 'code', text: 'x|y' }, { kind: 'plain', text: ' ' },
      { kind: 'link', text: 'site', href: 'https://a.b/c' }, { kind: 'plain', text: ' [no](javascript:alert(1)) <b>raw</b>' },
    ])
  })
})
