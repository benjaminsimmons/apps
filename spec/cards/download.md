# download.ts

**File:** `src/shared/download.ts`
**Tests:** `tests/download.test.ts`
**Depends on:** none

## Purpose
Saves text (an export or a calendar file) to the user's Downloads folder from the browser.

## Interface
```ts
export function downloadText(doc: Document, fileName: string, text: string, type: string): void
```

## Rules
- **blob**: it makes a `Blob` holding `text` with the given MIME `type`, and a link to it with `URL.createObjectURL`.
- **link**: it creates an `<a>` element with `href` set to that link and `download` set to `fileName`, adds it to `doc.body`, calls its `click()`, then removes it from the page.
- **revoke**: it calls `URL.revokeObjectURL` with the same link after clicking.

## Out of scope
Asking where to save, binary files.
