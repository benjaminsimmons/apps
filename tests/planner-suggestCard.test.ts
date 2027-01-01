import { describe, expect, it } from 'vitest'
import { CARD_HEADING, CARD_TEMPLATE, cardPrompt, parseCard } from '../src/planner/suggestCard.ts'
import { stepsPrompt } from '../src/planner/suggest.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const card = '# export.ts\n\n**File:** `src/planner/export.ts`\n\n## Purpose\nSaves tasks.\n\n## Rules\n- **csv**: one row per task.'

describe('planner suggestCard', () => {
  it('template: the shape sent has each part of a card, in order', () => {
    expect(CARD_TEMPLATE.split('\n').filter((l) => /^(#|\*\*)/.test(l)).map((l) => l.split(':**')[0])).toEqual([
      '# <file name>', '**File', '**Tests', '**Depends on', '## Purpose', '## Interface', '## Rules', '## Shape', '## Out of scope'])
  })
  it('prompt', () => {
    const task = sampleTask('a', 'tasks', { title: 'Export tasks as CSV', notes: 'For the spreadsheet' })
    const d = sampleData([task])
    const lines = cardPrompt(task, d).split('\n')
    expect(lines.slice(0, 2)).toEqual([
      'Draft a spec card for this task, for a developer to edit: the one source file that would do it.',
      'Reply with the card only, as Markdown, in exactly this shape:',
    ])
    const rest = lines.slice(2).join('\n')
    expect(rest.startsWith(CARD_TEMPLATE + '\n')).toBe(true)
    expect(rest).toContain('Write each rule as "- **rule-slug**: one behaviour". Leave out Shape when it adds nothing, and never write an "Exact code" section.')
    expect(rest.endsWith(stepsPrompt(task, d, false).split('\n').slice(2).join('\n'))).toBe(true)
  })
  it('parse', () => {
    expect(parseCard(card)).toBe(card)
    expect(parseCard('Here is the card:\n```markdown\n' + card + '\n```\nEdit as you like.')).toBe(card)
    expect(parseCard('Sure!\n\n' + card + '\n')).toBe(card)
    // A card with its own code block inside the fence is kept whole.
    const withCode = card + '\n\n## Interface\n```ts\nexport function f(): void\n```'
    expect(parseCard('```markdown\n' + withCode + '\n```')).toBe(withCode)
    expect(parseCard(withCode)).toBe(withCode)
    const long = parseCard('# x\n' + 'y'.repeat(4000))
    expect(long).toHaveLength(3000)
    expect(long?.endsWith('…')).toBe(true)
  })
  it('parse-unreadable', () => {
    expect(parseCard('')).toBeNull()
    expect(parseCard('I cannot write that.')).toBeNull()
    expect(parseCard('## Purpose only')).toBeNull()
  })
  it('heading', () => {
    expect(CARD_HEADING).toBe('## Spec card')
  })
})
