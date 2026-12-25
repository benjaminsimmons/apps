# shared replyJson.ts

**File:** `src/shared/replyJson.ts`
**Tests:** `tests/shared-replyJson.test.ts`
**Depends on:** none

## Purpose
Small checks for reading a list out of Gemini's reply: finding the array in the text, telling an object from
anything else, and taking a trimmed, length-limited string from a field. One home for helpers that the apps'
reply readers each wrote for themselves ("Menu planner: ask Gemini for takeaways nearby").

## Interface
```ts
export function isObject(value: unknown): value is Record<string, unknown>
/** The value trimmed and cut to `max` characters when it is a string, otherwise `''`. */
export function textOf(value: unknown, max: number): string
/** The array between the first `[` and the last `]` of the reply, or null. */
export function arrayIn(reply: string): unknown[] | null
```

## Rules
- **is-object**: `isObject` is true for a plain object such as `{ a: 1 }`, and false for `null`, an array, a string and a number.
- **text-of**: `textOf('  Thai  ', 60)` is `'Thai'`; `textOf('abcdef', 3)` is `'abc'` (trimmed first, then cut); `textOf(42, 10)`, `textOf(null, 10)` and `textOf(undefined, 10)` are `''`.
- **array-in**: `arrayIn` reads the text from the first `[` to the last `]`, both included, and parses it. It gives null when there is no `[`, when the last `]` comes before the first `[`, when the text does not parse, or when it parses to something that is not an array. Example: `arrayIn('Here: [1, {"a": 2}] done')` is `[1, { a: 2 }]`; `arrayIn('[1, 2')` is null.

## Shape
The whole file:
```ts
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The value trimmed and cut to `max` characters when it is a string, otherwise `''`. */
export function textOf(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** The array between the first `[` and the last `]` of the reply, or null. */
export function arrayIn(reply: string): unknown[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  return Array.isArray(parsed) ? (parsed as unknown[]) : null
}
```

## Out of scope
Moving the apps' existing private copies of `isObject` and `textOf` onto this file (a separate change), reading
a single object rather than an array.

## Exact code
Tested in a scratch copy; the runner applies it.

```
export function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The value trimmed and cut to `max` characters when it is a string, otherwise `''`. */
export function textOf(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/** The array between the first `[` and the last `]` of the reply, or null. */
export function arrayIn(reply: string): unknown[] | null {
  const start = reply.indexOf('[')
  const end = reply.lastIndexOf(']')
  if (start === -1 || end <= start) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(reply.slice(start, end + 1))
  } catch {
    return null
  }
  return Array.isArray(parsed) ? (parsed as unknown[]) : null
}
```
