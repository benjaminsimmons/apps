import { isValidDate } from '../planner/dates.ts'
import type { BookingInput } from './bookings.ts'
import { BOOKING_TYPES } from './types.ts'

export const NOTHING_FOUND = 'Gemini could not find a booking in that email. Fill in the form by hand.'

export function bookingPrompt(email: string): string {
  return [
    'Read this booking confirmation email and reply with only a JSON object, no other text.',
    'Use these keys: type (one of flight, stay, train, car, activity, other), title (a short name, for example Flight to Lisbon), date (YYYY-MM-DD), time (HH:MM in 24-hour time, or empty), place, ref (the booking reference).',
    'Leave a key out when the email does not say.',
    'Email:',
    email.trim()
  ].join('\n')
}

export function parseBookingReply(text: string): Partial<BookingInput> | null {
  // Find the first '{' and last '}' to extract JSON
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  
  if (start === -1 || end === -1 || start >= end) {
    return null
  }
  
  const jsonText = text.substring(start, end + 1)
  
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
  
  // Handle type
  if ('type' in parsed && typeof parsed.type === 'string') {
    const type = BOOKING_TYPES.find((t) => t === parsed.type)
    if (type) {
      result.type = type
    }
  }
  
  // Handle title
  if ('title' in parsed && typeof parsed.title === 'string' && parsed.title.trim() !== '') {
    result.title = parsed.title.trim()
  }
  
  // Handle date
  if ('date' in parsed && typeof parsed.date === 'string' && isValidDate(parsed.date)) {
    result.date = parsed.date
  }
  
  // Handle time
  if ('time' in parsed && typeof parsed.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.time)) {
    result.time = parsed.time
  }
  
  // Handle place
  if ('place' in parsed && typeof parsed.place === 'string' && parsed.place.trim() !== '') {
    result.place = parsed.place.trim()
  }
  
  // Handle ref
  if ('ref' in parsed && typeof parsed.ref === 'string' && parsed.ref.trim() !== '') {
    result.ref = parsed.ref.trim()
  }
  
  // Return null if no fields were kept
  if (Object.keys(result).length === 0) {
    return null
  }
  
  return result
}
