import { isValidDate } from '../planner/dates.ts'
import type { SpokenDate } from './phrase.ts'
import type { DateString } from './types.ts'

export const DATES_NOTHING = 'Gemini could not find any dates in that. Try again with one food and its date at a time.'

export function datesPrompt(text: string, names: string[], today: DateString): string {
  return [
    `Someone read out the best-before dates on food in their fridge. Today is ${today}.`,
    'Reply with only a JSON array, no other text. Give one object per food that has a date: {"item": the food as they said it, "date": the best-before date as YYYY-MM-DD}.',
    'Leave out any food without a date.',
    `The foods they bought this week: ${names.join(', ')}.`,
    'What they said:',
    text.trim(),
  ].join('\n')
}

export function parseDatesReply(reply: string): SpokenDate[] | null {
  const firstBracket = reply.indexOf('[')
  const lastBracket = reply.lastIndexOf(']')
  
  if (firstBracket === -1 || lastBracket === -1 || firstBracket >= lastBracket) {
    return null
  }
  
  const jsonPart = reply.slice(firstBracket, lastBracket + 1)
  
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonPart)
  } catch {
    return null
  }
  
  if (!Array.isArray(parsed)) {
    return null
  }
  
  const result: SpokenDate[] = []
  
  for (const entry of parsed) {
    if (typeof entry !== 'object' || entry === null) {
      continue
    }
    
    if (!('item' in entry) || typeof entry.item !== 'string') {
      continue
    }
    
    if (!('date' in entry) || typeof entry.date !== 'string') {
      continue
    }
    
    const item = entry.item.trim().toLowerCase()
    if (item === '') {
      continue
    }
    
    const date = entry.date
    
    if (!isValidDate(date)) {
      continue
    }
    
    result.push({ item, date })
  }
  
  return result.length > 0 ? result : null
}
