import { describe, expect, it } from 'vitest'
import { HOWTO_LINES, howToPrompt, parseHowTo } from '../src/exercise/howTo.ts'

describe('howTo', () => {
  it('prompt', () => {
    const lines = howToPrompt('  Wall sit ', 'Held for seconds', ['seconds']).split('\n')
    expect(lines).toHaveLength(9)
    expect(lines[0]).toBe('Explain how to do one exercise safely and well, for an adult who may be a beginner, with little or no equipment.')
    expect(lines[1]).toContain('plain text only')
    for (const start of ['"Tip: "', '"Avoid: "', '"Easier: "', '"Harder: "']) expect(lines.some((l) => l.includes(start)), start).toBe(true)
    expect(lines[7]).toBe('If you do not know this exercise, reply with only the word UNKNOWN.')
    expect(lines[8]).toBe('The exercise: Wall sit (Held for seconds, counted in seconds)')
    expect(howToPrompt('Walk', 'Walk', ['kilometres', 'seconds']).split('\n')[8]).toBe('The exercise: Walk (Walk, counted in kilometres and seconds)')
    expect(howToPrompt('Walk', 'Walk', []).split('\n')[8]).toBe('The exercise: Walk (Walk)')
    expect(howToPrompt('Walk', '', ['kilometres']).split('\n')[8]).toBe('The exercise: Walk')
  })
  it('clean', () => {
    const reply = '## Wall sit\r\n1. Stand with your back to a wall.\n2) Slide down until your knees are bent.\n- **Tip:** Keep breathing.\n* Avoid: Knees past toes.\n• __Easier:__ Slide down less.\n   Harder: Hold longer.  '
    expect(parseHowTo(reply)).toBe('Wall sit\nStand with your back to a wall.\nSlide down until your knees are bent.\nTip: Keep breathing.\nAvoid: Knees past toes.\nEasier: Slide down less.\nHarder: Hold longer.')
  })
  it('drop', () => {
    expect(parseHowTo('One.\n\n   \nTwo.')).toBe('One.\nTwo.')
    const many = Array.from({ length: 20 }, (_, i) => 'Line ' + i + '.').join('\n')
    expect(parseHowTo(many).split('\n')).toHaveLength(HOWTO_LINES)
    expect(HOWTO_LINES).toBe(12)
  })
  it('unknown', () => {
    expect(parseHowTo('UNKNOWN')).toBe('')
    expect(parseHowTo('  unknown \n')).toBe('')
    expect(parseHowTo('')).toBe('')
    expect(parseHowTo('\n - \n')).toBe('')
    expect(parseHowTo('Unknown.\nStand up.')).toBe('Unknown.\nStand up.')
  })
})
