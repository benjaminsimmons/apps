# shared attachContext.ts

**File:** `src/shared/attachContext.ts`
**Tests:** none
**Depends on:** `src/shared/attachments.ts`

## Purpose
Two React contexts, so an attachment box deep in a details panel knows where files go and whose they are, without passing them through every component.

## Interface
```ts
import { createContext } from 'react'
import type { AttachmentKey, AttachmentStore } from './attachments.ts'

export const AttachmentStoreContext = createContext<AttachmentStore | null>(null)
export const AttachmentKeyContext = createContext<AttachmentKey | null>(null)
```

## Rules
- **defaults**: both default to null: no store means data is kept only in this browser; no key means no record is open.

## Out of scope
Everything else.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import { createContext } from 'react'
import type { AttachmentKey, AttachmentStore } from './attachments.ts'

/** Where attached files are kept: set by the app around every app, null when data is saved only in this browser. */
export const AttachmentStoreContext = createContext<AttachmentStore | null>(null)

/** The record whose details are open (a task in Planner), so an attachment box knows whose folder to use. */
export const AttachmentKeyContext = createContext<AttachmentKey | null>(null)
```
