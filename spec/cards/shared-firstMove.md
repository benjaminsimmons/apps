# shared firstMove.ts

**File:** `src/shared/firstMove.ts`
**Tests:** `tests/shared-firstMove.test.ts`
**Depends on:** `src/shared/storage.ts`

## Purpose
The first time someone moves to Google Drive or OneDrive, what this browser already kept is copied there,
so nothing seems lost. Both services use this one file.

## Interface
```ts
import type { TextStore } from './storage.ts'

export function withFirstMove(remote: TextStore, local: TextStore): TextStore
```

## Rules
- **first-move-same**: the store has `remote`'s `kind` and `label`, and its `write(name, text)` is `remote.write(name, text)` only; `local` is never written.
- **first-move-remote**: `read(name)` reads `remote.read(name)`; when that is not `null` it is the answer, and `local` is not read.
- **first-move-copy**: when `remote` gives `null`, it reads `local.read(name)`; when that is not `null` it writes that text to `remote` under the same name, then resolves to it. Example: Drive has no `trip.json` and this browser has `'{"trips":[]}'`: the read gives `'{"trips":[]}'` and Drive now holds it.
- **first-move-none**: when both give `null`, it resolves to `null` and writes nothing.

## Shape
```ts
export function withFirstMove(remote: TextStore, local: TextStore): TextStore {
  return {
    ...remote,
    async read(name) {
      const text = await remote.read(name)
      if (text !== null) return text
      const kept = await local.read(name)
      if (kept !== null) await remote.write(name, kept)
      return kept
    },
  }
}
```

## Out of scope
Merging two copies, and choosing which services use it (`src/useAppStore.ts`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { TextStore } from './storage.ts'

/** A remote store that, the first time it has no file, copies this browser's file into it. */
export function withFirstMove(remote: TextStore, local: TextStore): TextStore {
  return {
    ...remote,
    async read(name) {
      const text = await remote.read(name)
      if (text !== null) return text
      const kept = await local.read(name)
      if (kept !== null) await remote.write(name, kept)
      return kept
    },
  }
}
```
