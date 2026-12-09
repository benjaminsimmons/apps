import { describe, expect, it } from 'vitest'
import { CLAUDE_NEW, claudeUrl, importPrompt } from '../src/shared/askClaude.ts'

describe('askClaude', () => {
  it('url', () => {
    expect(claudeUrl('a b')).toBe('https://claude.ai/new?q=a%20b')
    expect(claudeUrl('x&y')).toBe(CLAUDE_NEW + '?q=x%26y')
  })
  it('import-prompt', () => {
    expect(importPrompt('Find my booking emails.', 'https://h/#/planner/import', 'https://h/#/planner/for-ai')).toBe(
      [
        'Find my booking emails.',
        'Open https://h/#/planner/import in Chrome with Claude in Chrome.',
        'Read the import format at https://h/#/planner/for-ai, paste the data into the "Paste to import" box in that format, check the preview, and press Import.',
        'Do not change anything else in the app.',
      ].join('\n'),
    )
  })
})
