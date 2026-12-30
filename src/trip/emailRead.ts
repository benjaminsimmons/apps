import { BOOKING_TYPES } from './types.ts'
import type { BookingInput } from './bookings.ts'
import { isAmount } from './costs.ts'
import { isValidDate } from '../shared/dates.ts'

export const NOTHING_FOUND = 'Gemini could not find a booking in that email. Fill in the form by hand.'

export function bookingPrompt(email: string): string {
  return [
    'Read this booking confirmation email and reply with only a JSON object, no other text.',
    'If the email is not a booking confirmation, reply with {} and nothing else.',
    'Use these keys: type (one of flight, stay, train, car, activity, other), title (a short name, for example Flight to Lisbon), date (YYYY-MM-DD; for a stay the check-in date), endDate (YYYY-MM-DD; only for a stay, the check-out date), time (HH:MM in 24-hour time, or empty), place, ref (the booking reference), cost (the total price as a number with no symbol, only when it is in Australian dollars).',
    'A date like 04/02/2027 from a US company (Amtrak, United, Delta, Marriott) is month/day; otherwise day/month.',
    'Leave a key out when the email does not say.',
    'Email:',
    email.trim()
  ].join('\n')
}

export function parseBookingReply(text: string): Partial<BookingInput> | null {
  const firstBrace = text.indexOf('{')
  const lastBrace = text.lastIndexOf('}')
  
  if (firstBrace === -1 || lastBrace === -1 || firstBrace >= lastBrace) {
    return null
  }
  
  const jsonText = text.substring(firstBrace, lastBrace + 1)
  
  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    return null
  }
  
  if (typeof parsed !== 'object' || parsed === null) {
    return null
  }
  
  const result: Partial<BookingInput> = {}
  
  if ('type' in parsed && typeof parsed.type === 'string') {
    const type = BOOKING_TYPES.find((t) => t === parsed.type)
    if (type) {
      result.type = type
    }
  }
  
  if ('title' in parsed && typeof parsed.title === 'string' && parsed.title.trim() !== '') {
    result.title = parsed.title.trim()
  }
  
  if ('date' in parsed && typeof parsed.date === 'string' && isValidDate(parsed.date)) {
    result.date = parsed.date
  }
  
  if ('endDate' in parsed && typeof parsed.endDate === 'string' && isValidDate(parsed.endDate)) {
    result.endDate = parsed.endDate
  }
  
  if ('time' in parsed && typeof parsed.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.time)) {
    result.time = parsed.time
  }
  
  if ('place' in parsed && typeof parsed.place === 'string' && parsed.place.trim() !== '') {
    result.place = parsed.place.trim()
  }
  
  if ('ref' in parsed && typeof parsed.ref === 'string' && parsed.ref.trim() !== '') {
    result.ref = parsed.ref.trim()
  }
  
  if ('cost' in parsed && typeof parsed.cost === 'number' && isAmount(parsed.cost)) {
    result.cost = parsed.cost
  }
  
  // Return null if no fields were kept
  if (Object.keys(result).length === 0) {
    return null
  }
  
  return result
}
