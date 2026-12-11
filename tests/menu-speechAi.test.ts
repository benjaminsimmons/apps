import { describe, expect, it } from 'vitest'
import { DATES_NOTHING, datesPrompt, parseDatesReply } from '../src/menu/speechAi.ts'

describe('menu speechAi', () => {
  it('prompt', () => {
    const lines = datesPrompt('  um the mince is good till new years day  ', ['Beef mince', 'Chicken thighs'], '2026-12-28').split('\n')
    expect(lines).toEqual([
      'Someone read out the best-before dates on food in their fridge. Today is 2026-12-28.',
      'Reply with only a JSON array, no other text. Give one object per food that has a date: {"item": the food as they said it, "date": the best-before date as YYYY-MM-DD}.',
      'Leave out any food without a date.',
      'The foods they bought this week: Beef mince, Chicken thighs.',
      'What they said:',
      'um the mince is good till new years day',
    ])
    expect(DATES_NOTHING).toMatch(/^Gemini could not find any dates/)
  })
  it('find-json', () => {
    expect(parseDatesReply('```json\n[{"item":"Mince","date":"2027-01-01"}]\n```')).toEqual([{ item: 'mince', date: '2027-01-01' }])
    expect(parseDatesReply('No dates here.')).toBeNull()
    expect(parseDatesReply('[not json]')).toBeNull()
    expect(parseDatesReply('{"item":"mince","date":"2027-01-01"}')).toBeNull()
  })
  it('entries', () => {
    const reply = JSON.stringify([
      { item: ' Mince Meat ', date: '2027-01-01', note: 'x' },
      { item: 'chicken', date: '2 Jan' },
      { item: '  ', date: '2027-01-02' },
      { item: 5, date: '2027-01-02' },
      'cream 2027-01-03',
      null,
      { item: 'cream', date: '2027-01-03' },
    ])
    expect(parseDatesReply(reply)).toEqual([{ item: 'mince meat', date: '2027-01-01' }, { item: 'cream', date: '2027-01-03' }])
  })
  it('empty', () => {
    expect(parseDatesReply('[]')).toBeNull()
    expect(parseDatesReply('[{"item":"milk"}]')).toBeNull()
  })
  it('no-any', () => {
    expect(parseDatesReply('[{"item":"milk","date":"2027-02-30"}]')).toBeNull()
  })
})
