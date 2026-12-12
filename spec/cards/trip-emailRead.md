# trip emailRead.ts

**File:** `src/trip/emailRead.ts`
**Tests:** `tests/trip-emailRead.test.ts`
**Depends on:** `src/shared/dates.ts`, `src/trip/types.ts`, `src/trip/bookings.ts`

## Purpose
The optional Gemini step: the question asked about a pasted confirmation email, and reading Gemini's answer back
into booking form fields. The user always checks the fields before saving.

## Interface
```ts
import type { BookingInput } from './bookings.ts'

export const NOTHING_FOUND = 'Gemini could not find a booking in that email. Fill in the form by hand.'

export function bookingPrompt(email: string): string
export function parseBookingReply(text: string): Partial<BookingInput> | null
```

## Rules
- **prompt**: `bookingPrompt(email)` is these lines joined with `\n`: `Read this booking confirmation email and reply with only a JSON object, no other text.`, `If the email is not a booking confirmation, reply with {} and nothing else.`, `Use these keys: type (one of flight, stay, train, car, activity, other), title (a short name, for example Flight to Lisbon), date (YYYY-MM-DD; for a stay the check-in date), time (HH:MM in 24-hour time, or empty), place, ref (the booking reference).`, `A date like 04/02/2027 from a US company (Amtrak, United, Delta, Marriott) is month/day; otherwise day/month.`, `Leave a key out when the email does not say.`, `Email:`, then the email text trimmed.
- **find-json**: `parseBookingReply` reads the text from the first `{` to the last `}` (so code fences or words around it do not matter) with `JSON.parse`; when there is no such part, it is not JSON, or it is not an object, it returns null.
- **fields**: it keeps `type` only when it is in `BOOKING_TYPES`, checked and kept with exactly `const type = BOOKING_TYPES.find((t) => t === parsed.type); if (type) result.type = type` (never `BOOKING_TYPES.includes(...)`, which does not typecheck on a string); `title`, `place` and `ref` when they are non-blank strings (trimmed); `date` only when it passes `isValidDate`; `time` only when it matches `/^([01]\d|2[0-3]):[0-5]\d$/`. Other keys are ignored.
- **empty**: when no field is kept, it returns null.

## Shape
The whole file, exactly; only `bookingPrompt` differs from the file as it stands (the prompt was scored with real made-up emails in `scripts/gemini_eval`):
```ts
import { BOOKING_TYPES } from './types.ts'
import type { BookingInput } from './bookings.ts'
import { isValidDate } from '../shared/dates.ts'

export const NOTHING_FOUND = 'Gemini could not find a booking in that email. Fill in the form by hand.'

export function bookingPrompt(email: string): string {
  return [
    'Read this booking confirmation email and reply with only a JSON object, no other text.',
    'If the email is not a booking confirmation, reply with {} and nothing else.',
    'Use these keys: type (one of flight, stay, train, car, activity, other), title (a short name, for example Flight to Lisbon), date (YYYY-MM-DD; for a stay the check-in date), time (HH:MM in 24-hour time, or empty), place, ref (the booking reference).',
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
  
  if ('time' in parsed && typeof parsed.time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.time)) {
    result.time = parsed.time
  }
  
  if ('place' in parsed && typeof parsed.place === 'string' && parsed.place.trim() !== '') {
    result.place = parsed.place.trim()
  }
  
  if ('ref' in parsed && typeof parsed.ref === 'string' && parsed.ref.trim() !== '') {
    result.ref = parsed.ref.trim()
  }
  
  // Return null if no fields were kept
  if (Object.keys(result).length === 0) {
    return null
  }
  
  return result
}
```

## Out of scope
Calling Gemini (the page uses `askGemini` from `src/shared/gemini.ts`).
