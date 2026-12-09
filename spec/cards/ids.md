# ids.ts

**File:** `src/shared/ids.ts`
**Tests:** `tests/ids.test.ts`
**Depends on:** none

## Purpose
Makes unique ids for records such as lists and tasks.

## Interface
```ts
export function newId(): string
```

## Rules
- **uses-random-uuid**: returns `crypto.randomUUID()`. Example: `newId()` gives a string like `'3b241101-e2bb-4255-8caf-4136c566a962'`.
- **unique**: 1,000 calls give 1,000 different ids.

## Out of scope
Fallbacks for browsers without `crypto.randomUUID`.
