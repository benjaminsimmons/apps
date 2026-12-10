# trip emailRead.ts

**File:** `src/trip/emailRead.ts`
**Tests:** `tests/trip-emailRead.test.ts`
**Depends on:** `src/planner/dates.ts`, `src/trip/types.ts`, `src/trip/bookings.ts`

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
- **prompt**: `bookingPrompt(email)` is these lines joined with `\n`: `Read this booking confirmation email and reply with only a JSON object, no other text.`, `Use these keys: type (one of flight, stay, train, car, activity, other), title (a short name, for example Flight to Lisbon), date (YYYY-MM-DD), time (HH:MM in 24-hour time, or empty), place, ref (the booking reference).`, `Leave a key out when the email does not say.`, `Email:`, then the email text trimmed.
- **find-json**: `parseBookingReply` reads the text from the first `{` to the last `}` (so code fences or words around it do not matter) with `JSON.parse`; when there is no such part, it is not JSON, or it is not an object, it returns null.
- **fields**: it keeps `type` only when it is in `BOOKING_TYPES`, checked and kept with exactly `const type = BOOKING_TYPES.find((t) => t === parsed.type); if (type) result.type = type` (never `BOOKING_TYPES.includes(...)`, which does not typecheck on a string); `title`, `place` and `ref` when they are non-blank strings (trimmed); `date` only when it passes `isValidDate`; `time` only when it matches `/^([01]\d|2[0-3]):[0-5]\d$/`. Other keys are ignored.
- **empty**: when no field is kept, it returns null.

## Out of scope
Calling Gemini (the page uses `askGemini` from `src/shared/gemini.ts`).
