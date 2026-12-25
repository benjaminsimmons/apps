import { describe, expect, it } from 'vitest'
import { parseReceiptReply, receiptPrompt } from '../src/menu/receiptAi.ts'

describe('menu receiptAi', () => {
  it('prompt', () => {
    const prompt = receiptPrompt('  ALDI\nBEEF MINCE 7.99  ', ['ALDI', 'Coles'])
    expect(prompt.split('\n')[0]).toBe('Here is the text of a supermarket receipt.')
    expect(prompt).toContain('Reply with only a JSON object, no other text: {"shop": the shop\'s name, or "" when it is not clear, "items": the things bought, each once}.')
    expect(prompt).toContain('Write each item as a plain food or product name, such as "Beef mince" or "Milk 2L", without prices, codes or quantities.')
    expect(prompt).toContain('Leave out totals, payments, discounts and any line that is not a thing bought.')
    expect(prompt).toContain('If the shop is one of these, use this spelling: ALDI, Coles.')
    expect(prompt.endsWith('The receipt:\nALDI\nBEEF MINCE 7.99')).toBe(true)
    expect(receiptPrompt('x', [])).not.toContain('If the shop is one of these')
  })
  it('reply', () => {
    expect(parseReceiptReply('Sure:\n```json\n{"shop": " ALDI ", "items": ["Beef mince", " milk ", "Milk", "", 3]}\n```')).toEqual({ shop: 'ALDI', items: ['Beef mince', 'milk'] })
    expect(parseReceiptReply('{"items": ["Bread"]}')).toEqual({ shop: '', items: ['Bread'] })
    expect(parseReceiptReply('{"shop": 4, "items": ["Bread"]}')).toEqual({ shop: '', items: ['Bread'] })
  })
  it('reply-refused', () => {
    for (const bad of ['no json here', '{"items": []}', '{"items": "Bread"}', '{not json}', '[1, 2]']) expect(parseReceiptReply(bad), bad).toBeNull()
  })
})
