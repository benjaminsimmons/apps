# shared savedPages.ts

**File:** `src/shared/savedPages.ts`
**Tests:** `tests/shared-savedPages.test.ts`
**Depends on:** `src/shared/records.ts`, `src/shared/aiAnswer.ts`, `src/shared/dates.ts`

## Purpose
The web pages Gemini built that you chose to keep ("Save and view Gemini's pages", part of "Apps: the Ask an AI panel opens Gemini's answer in a new page,
as a file or a checked web page, not as text on the page"). Each app keeps them in its own data file as an optional `pages` list of records,
so they merge across devices like everything else. These are the plain changes to that list; each app's actions call them.

## Interface
```ts
import type { Rec } from './records.ts'

export interface SavedPage extends Rec {
  name: string
  /** The whole web page, as Gemini wrote it. */
  html: string
  /** The day it was saved, YYYY-MM-DD. */
  savedOn: string
}

export const PAGE_NAME_MAX = 80
export const NAME_NEEDED = 'Give the page a name.'
export const PAGE_NOT_FOUND = 'That page no longer exists.'

/** A name for a new page from what was asked: its first line, trimmed, cut to `PAGE_NAME_MAX` characters; `Gemini's page` when that is empty. */
export function pageName(request: string): string
/** The live pages, in the order saved. */
export function livePages(pages: SavedPage[] | undefined): SavedPage[]
export function addPage(pages: SavedPage[] | undefined, name: string, html: string, now: Date, id: string): SavedPage[]
export function renamePage(pages: SavedPage[] | undefined, id: string, name: string, now: Date): SavedPage[]
export function deletePage(pages: SavedPage[] | undefined, id: string, now: Date): SavedPage[]
/** True when `value` is a saved page as written in a data file. */
export function isSavedPage(value: unknown): boolean
```

## Rules
- **name**: `pageName` takes the first line of `request`, trimmed, and cuts it to `PAGE_NAME_MAX` characters (then trims again); `Gemini's page` when that leaves `''`.
- **live**: `livePages` keeps the pages without `deleted: true`, in order; `[]` for `undefined`.
- **add**: `addPage` trims the name and throws `new Error(NAME_NEEDED)` when that is `''`. It throws `new Error(NOT_A_PAGE)` (from `./aiAnswer.ts`) when `html` is longer than `PAGE_MAX`.
  Otherwise it gives the list (or `[]`) with `{ id, updatedAt: now.toISOString(), name, html, savedOn }` added at the end, where `savedOn` is `todayString(now)` from `./dates.ts`
  and the name is cut to `PAGE_NAME_MAX` characters.
- **rename**: `renamePage` trims the name and throws `NAME_NEEDED` when empty; it throws `new Error(PAGE_NOT_FOUND)` when no live page has the id.
  Otherwise the page gets the new name (cut to `PAGE_NAME_MAX`) and `updatedAt`; the others are unchanged.
- **delete**: `deletePage` throws `PAGE_NOT_FOUND` when no live page has the id; otherwise the page is kept with `deleted: true` and a new `updatedAt`, so the deletion merges.
- **valid**: `isSavedPage` is true for an object with string `id`, `updatedAt`, `name`, `html` and `savedOn`, and `deleted` either missing or a boolean.
- **errors**: the functions never change the list they are given.

## Shape
The whole file, exactly:
```ts
import type { Rec } from './records.ts'
import { NOT_A_PAGE, PAGE_MAX } from './aiAnswer.ts'
import { todayString } from './dates.ts'

export interface SavedPage extends Rec {
  name: string
  /** The whole web page, as Gemini wrote it. */
  html: string
  /** The day it was saved, YYYY-MM-DD. */
  savedOn: string
}

export const PAGE_NAME_MAX = 80
export const NAME_NEEDED = 'Give the page a name.'
export const PAGE_NOT_FOUND = 'That page no longer exists.'

const cut = (name: string) => name.trim().slice(0, PAGE_NAME_MAX).trim()

/** A name for a new page from what was asked: its first line, trimmed, cut to `PAGE_NAME_MAX` characters; `Gemini's page` when that is empty. */
export function pageName(request: string): string {
  const name = cut(request.trim().split('\n')[0])
  return name === '' ? "Gemini's page" : name
}

/** The live pages, in the order saved. */
export function livePages(pages: SavedPage[] | undefined): SavedPage[] {
  return (pages ?? []).filter((p) => p.deleted !== true)
}

function named(name: string): string {
  const n = cut(name)
  if (n === '') throw new Error(NAME_NEEDED)
  return n
}

function find(pages: SavedPage[] | undefined, id: string): SavedPage[] {
  const list = pages ?? []
  if (!list.some((p) => p.id === id && p.deleted !== true)) throw new Error(PAGE_NOT_FOUND)
  return list
}

export function addPage(pages: SavedPage[] | undefined, name: string, html: string, now: Date, id: string): SavedPage[] {
  const n = named(name)
  if (html.length > PAGE_MAX) throw new Error(NOT_A_PAGE)
  return [...(pages ?? []), { id, updatedAt: now.toISOString(), name: n, html, savedOn: todayString(now) }]
}

export function renamePage(pages: SavedPage[] | undefined, id: string, name: string, now: Date): SavedPage[] {
  const n = named(name)
  return find(pages, id).map((p) => (p.id === id ? { ...p, name: n, updatedAt: now.toISOString() } : p))
}

export function deletePage(pages: SavedPage[] | undefined, id: string, now: Date): SavedPage[] {
  return find(pages, id).map((p) => (p.id === id ? { ...p, deleted: true, updatedAt: now.toISOString() } : p))
}

/** True when `value` is a saved page as written in a data file. */
export function isSavedPage(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const v = value as Record<string, unknown>
  return typeof v.id === 'string' && typeof v.updatedAt === 'string' && typeof v.name === 'string' && typeof v.html === 'string'
    && typeof v.savedOn === 'string' && (v.deleted === undefined || typeof v.deleted === 'boolean')
}
```

## Out of scope
Opening a page (`./aiAnswer.ts` boxes it, `./AskAiPanel.tsx` shows the list), each app's file format (its `transfer.ts`), turning the thrown errors into app errors (each app's actions).
