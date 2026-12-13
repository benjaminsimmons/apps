import type { Measure } from './types.ts'

export const HOWTO_NOTHING = 'Gemini did not write a how-to for this. Try again, or write it yourself.'
/** The most lines kept from Gemini's reply. */
export const HOWTO_LINES = 12

export function howToPrompt(name: string, typeName: string, measures: Measure[]): string {
  let exercise = 'The exercise: ' + name.trim()
  if (typeName !== '') {
    exercise += ' (' + typeName
    if (measures.length > 0) exercise += ', counted in ' + measures.join(' and ')
    exercise += ')'
  }
  return [
    'Explain how to do one exercise safely and well, for an adult who may be a beginner, with little or no equipment.',
    'Reply with plain text only: no markdown, no headings, no bullets and no numbering. Write one short sentence per line, in this order:',
    '3 to 5 lines of steps: how to start, how to move, and how to finish;',
    'one line starting "Tip: " about good form or breathing;',
    'one line starting "Avoid: " with the most common mistake;',
    'one line starting "Easier: " with a gentler version;',
    'one line starting "Harder: " with a harder version.',
    'If you do not know this exercise, reply with only the word UNKNOWN.',
    exercise,
  ].join('\n')
}

export function parseHowTo(reply: string): string {
  const lines = reply
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replaceAll('**', '')
        .replaceAll('__', '')
        .replace(/^(?:[-*•]|\d+[.)])\s*/, '')
        .replace(/^#+\s*/, '')
        .trim(),
    )
    .filter((line) => line !== '')
    .slice(0, HOWTO_LINES)
  if (lines.length === 0) return ''
  if (lines.length === 1 && lines[0].toUpperCase() === 'UNKNOWN') return ''
  return lines.join('\n')
}
