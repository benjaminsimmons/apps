import { describe, expect, it } from 'vitest'
import { askGemini } from '../src/shared/gemini.ts'
import { geminiReply } from './gemini-reply.ts'

// "Planner: a readiness check with Gemini before Start work, in place of the spec card draft".
describe('gemini files', () => {
  it('files: each file goes after the question as an inline part, in order', async () => {
    const asked: string[] = []
    await askGemini(geminiReply('ok', asked), 'k', 'Is it ready?', undefined, [{ mimeType: 'image/png', data: 'iVBOR' }, { mimeType: 'application/pdf', data: 'JVBER' }])
    expect(asked[0]).toBe(JSON.stringify({ contents: [{ parts: [
      { text: 'Is it ready?' },
      { inlineData: { mimeType: 'image/png', data: 'iVBOR' } },
      { inlineData: { mimeType: 'application/pdf', data: 'JVBER' } },
    ] }] }))
  })
  it('files: with no files, or an empty list, the request holds the question alone', async () => {
    const asked: string[] = []
    await askGemini(geminiReply('ok', asked), 'k', 'Hi')
    await askGemini(geminiReply('ok', asked), 'k', 'Hi', undefined, [])
    const alone = JSON.stringify({ contents: [{ parts: [{ text: 'Hi' }] }] })
    expect(asked).toEqual([alone, alone])
  })
})
