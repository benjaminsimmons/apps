# edition.ts

**File:** `src/shared/edition.ts`
**Tests:** `tests/edition.test.ts`
**Depends on:** none

## Purpose
Says whether this build is the main version or the test version of the apps. Both are published at the
same web address (the test one under `/test/`), so they would share the browser's saved data; the test
version saves under its own name, so trying new work never touches what is saved in the main version.

## Interface
```ts
export interface Edition {
  /** True in the test version. */
  test: boolean
  /** The start of every name this build saves under in the browser. */
  prefix: string
  /** Shown at the top of every page and in the tab title; '' in the main version. */
  label: string
}

export const TEST_LABEL = 'Test version'

/** Reads the build's settings: VITE_EDITION set to 'test' makes the test version. */
export function editionFrom(env: { VITE_EDITION?: string }): Edition

/** This build's edition. */
export const EDITION: Edition
```

## Rules
- **main**: `editionFrom({})`, and any `VITE_EDITION` other than exactly `'test'`, gives `{ test: false, prefix: 'apps:', label: '' }`.
- **test**: `editionFrom({ VITE_EDITION: 'test' })` gives `{ test: true, prefix: 'apps-test:', label: TEST_LABEL }`.
- **this-build**: `EDITION` is `editionFrom(import.meta.env as { VITE_EDITION?: string })`, exactly as in the Shape.

## Shape
```ts
export const TEST_LABEL = 'Test version'

export function editionFrom(env: { VITE_EDITION?: string }): Edition {
  const test = env.VITE_EDITION === 'test'
  return { test, prefix: test ? 'apps-test:' : 'apps:', label: test ? TEST_LABEL : '' }
}

export const EDITION: Edition = editionFrom(import.meta.env as { VITE_EDITION?: string })
```

## Out of scope
Any other edition; where the build sets `VITE_EDITION` (the publishing workflow does).
