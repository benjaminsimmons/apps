# planner searchStart.ts

**File:** `src/planner/searchStart.ts`
**Tests:** `tests/planner-searchStart.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/views.ts`

## Purpose
How an advanced search opened from the search box or from a list starts, and what a search page keeps in its web address
("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box").
The words and lists travel in the address (`#/planner/advanced-search?q=<words>&lists=<id>,<id>`), so a link opens the same start. Pure functions.

## Interface
```ts
import type { Condition, PlannerData } from './types.ts'

/** What an advanced search starts with. */
export interface SearchStart {
  /** The words typed, trimmed; '' for none. */
  words: string
  /** The lists searched, in the order given; empty for every list. */
  listIds: string[]
}

export function readStart(params: Record<string, string>, data: PlannerData): SearchStart
export function startParams(start: SearchStart): Record<string, string>
export function startGroups(start: SearchStart, newId: () => string): Condition[][]
export function keptParams(view: string, params: Record<string, string>): Record<string, string>
```

## Rules
- **read-start**: `readStart(params, data)` gives `words`, the text of `params.q` trimmed (`''` when there is none), and `listIds`, `params.lists` split at commas, each part trimmed, keeping only the ids of lists in `liveLists(data)`, each once, in the order given. Example: `readStart({ q: '  milk  ', lists: 'shop, old,nowhere,shop,tasks' }, data)`, where `old` is a deleted list, gives `{ words: 'milk', listIds: ['shop', 'tasks'] }`. `readStart({}, data)` gives `{ words: '', listIds: [] }`.
- **start-params**: `startParams(start)` is the address parameters for a start, keys in this order: `q`, the words trimmed, only when that is not `''`; then `lists`, the ids joined with `,`, only when there is at least one. Example: `startParams({ words: ' milk ', listIds: ['shop', 'tasks'] })` gives `{ q: 'milk', lists: 'shop,tasks' }`; `startParams({ words: '  ', listIds: [] })` gives `{}`.
- **start-groups**: `startGroups(start, newId)` gives `[]` when the words, trimmed, are `''` and there are no lists. Otherwise one group: first, when the words are not blank, `{ id: newId(), field: 'words', text: <the words, trimmed> }`; then, when there is at least one list, `{ id: newId(), field: 'list', values: <a copy of listIds> }`. `newId` is called once for each condition, in that order. Example: `startGroups({ words: 'milk', listIds: ['shop'] }, newId)` with ids `c1`, `c2` gives `[[{ id: 'c1', field: 'words', text: 'milk' }, { id: 'c2', field: 'list', values: ['shop'] }]]`.
- **kept-params**: `keptParams(view, params)` is what a page keeps in its address when a task opens or closes on it. On `search`, `q` when `params` has it (even `''`). On `advanced-search`, `q` and then `lists`, each when `params` has it. On any other view, `{}`. Nothing else, such as `task` or `select`, is kept. Example: `keptParams('advanced-search', { q: 'milk', lists: 'shop', task: 'a' })` gives `{ q: 'milk', lists: 'shop' }`; `keptParams('list', { q: 'milk', task: 'a' })` gives `{}`.

## Out of scope
Building the address itself (`routeHash` in `src/shared/router.ts`), running the search (`query.ts`), and showing it (`AdvancedSearchView.tsx`).

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { Condition, PlannerData } from './types.ts'
import { liveLists } from './views.ts'

/** What an advanced search starts with. */
export interface SearchStart {
  /** The words typed, trimmed; '' for none. */
  words: string
  /** The lists searched, in the order given; empty for every list. */
  listIds: string[]
}

/** The start an address gives: its words trimmed, and the live lists it names, each once, in the order given. */
export function readStart(params: Record<string, string>, data: PlannerData): SearchStart {
  const known = new Set(liveLists(data).map((l) => l.id))
  const listIds: string[] = []
  for (const part of (params.lists ?? '').split(',')) {
    const id = part.trim()
    if (known.has(id) && !listIds.includes(id)) listIds.push(id)
  }
  return { words: (params.q ?? '').trim(), listIds }
}

/** The address parameters for a start: q for words, then lists for at least one list. */
export function startParams(start: SearchStart): Record<string, string> {
  const params: Record<string, string> = {}
  const words = start.words.trim()
  if (words !== '') params.q = words
  if (start.listIds.length > 0) params.lists = start.listIds.join(',')
  return params
}

/** The conditions a start gives: one group, the words first and then the lists; none when there is neither. */
export function startGroups(start: SearchStart, newId: () => string): Condition[][] {
  const words = start.words.trim()
  const group: Condition[] = []
  if (words !== '') group.push({ id: newId(), field: 'words', text: words })
  if (start.listIds.length > 0) group.push({ id: newId(), field: 'list', values: [...start.listIds] })
  return group.length === 0 ? [] : [group]
}

/** What a page keeps in its address when a task opens or closes on it. */
export function keptParams(view: string, params: Record<string, string>): Record<string, string> {
  const keys = view === 'search' ? ['q'] : view === 'advanced-search' ? ['q', 'lists'] : []
  const kept: Record<string, string> = {}
  for (const key of keys) if (params[key] !== undefined) kept[key] = params[key]
  return kept
}
```
