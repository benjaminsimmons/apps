# menu extras.ts

**File:** `src/menu/extras.ts`
**Tests:** `tests/menu-extras.test.ts`
**Depends on:** `src/menu/types.ts`, `src/menu/week.ts`, `src/shared/records.ts`

## Purpose
Extra items, such as milk or toilet paper: things bought that are not in any meal. They are kept in a saved
list so they are quick to add to a week's shopping list. This file also holds the week's shopping ticks: items
already at home, which leave this week's list. Part of "Menu planner: edit the shopping list (remove what we
have, add extra items)".

## Interface
```ts
import type { Aisle, Extra, MenuData } from './types.ts'

export interface ExtraInput {
  name: string
  /** `''` when any shop will do. */
  shop: string
  aisle: Aisle
}

export const EXTRA_NAME = 'Give the item a name.'
export const EXTRA_TAKEN = 'There is already an extra item with that name.'
export const NO_EXTRA = 'That item no longer exists.'
export const NO_WEEK = 'Start a week under Pick meals first.'
export const EXTRA_NAME_MAX = 60

/** The saved extra items that are not deleted, by name. */
export function liveExtras(data: MenuData): Extra[]
export function addExtra(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData
export function updateExtra(data: MenuData, id: string, input: ExtraInput, now: Date): MenuData
export function deleteExtra(data: MenuData, id: string, now: Date): MenuData
/** Puts an item on this week's list by name: a saved one, or a new one saved first with the shop and aisle given (and the id given). */
export function addExtraToWeek(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData
export function removeExtraFromWeek(data: MenuData, extraId: string, now: Date): MenuData
/** Ticks a shopping list item (by `ingredientKey(name)`) as already at home, or puts it back on the list. */
export function toggleHave(data: MenuData, key: string, now: Date): MenuData
```

## Rules
- **clean**: names are trimmed and cut to `EXTRA_NAME_MAX` characters, and shops trimmed; an empty name throws `MenuError(EXTRA_NAME)`.
- **names**: two live extra items never share a name, ignoring case: adding or renaming to a taken name throws `MenuError(EXTRA_TAKEN)`.
- **records**: every change stamps the changed record's `updatedAt` with `now.toISOString()`; deleting sets `deleted: true` and keeps the record, so the deletion merges across devices. Changing or deleting an id that is not a live extra item throws `MenuError(NO_EXTRA)`.
- **week**: `addExtraToWeek`, `removeExtraFromWeek` and `toggleHave` change the current week (`currentWeek(data)` from `./week.ts`) and stamp it; with no current week they throw `MenuError(NO_WEEK)`.
  Adding an item already on the week's list leaves the list as it is. A new week starts with neither list, so both clear when a new week is started.
- **files**: a menu with no `extras` key gains one only when an extra item is added.

## Shape
The whole file, exactly:
```ts
import { MenuError, WEEK_ID, type Aisle, type Extra, type MenuData, type Week } from './types.ts'
import { byName, live } from '../shared/records.ts'
import { currentWeek } from './week.ts'

export interface ExtraInput {
  name: string
  /** `''` when any shop will do. */
  shop: string
  aisle: Aisle
}

export const EXTRA_NAME = 'Give the item a name.'
export const EXTRA_TAKEN = 'There is already an extra item with that name.'
export const NO_EXTRA = 'That item no longer exists.'
export const NO_WEEK = 'Start a week under Pick meals first.'
export const EXTRA_NAME_MAX = 60

/** The saved extra items that are not deleted, by name. */
export function liveExtras(data: MenuData): Extra[] {
  return [...live(data.extras ?? [])].sort(byName)
}

function clean(input: ExtraInput): ExtraInput {
  const name = input.name.trim().slice(0, EXTRA_NAME_MAX)
  if (name === '') throw new MenuError(EXTRA_NAME)
  return { name, shop: input.shop.trim(), aisle: input.aisle }
}

function findByName(data: MenuData, name: string): Extra | undefined {
  const key = name.trim().toLowerCase()
  return liveExtras(data).find((e) => e.name.toLowerCase() === key)
}

export function addExtra(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData {
  const tidy = clean(input)
  if (findByName(data, tidy.name) !== undefined) throw new MenuError(EXTRA_TAKEN)
  const extra: Extra = { id, updatedAt: now.toISOString(), ...tidy }
  return { ...data, extras: [...(data.extras ?? []), extra] }
}

export function updateExtra(data: MenuData, id: string, input: ExtraInput, now: Date): MenuData {
  if (liveExtras(data).find((e) => e.id === id) === undefined) throw new MenuError(NO_EXTRA)
  const tidy = clean(input)
  const same = findByName(data, tidy.name)
  if (same !== undefined && same.id !== id) throw new MenuError(EXTRA_TAKEN)
  const extras = (data.extras ?? []).map((e) => (e.id === id ? { ...e, ...tidy, updatedAt: now.toISOString() } : e))
  return { ...data, extras }
}

export function deleteExtra(data: MenuData, id: string, now: Date): MenuData {
  if (liveExtras(data).find((e) => e.id === id) === undefined) throw new MenuError(NO_EXTRA)
  const extras = (data.extras ?? []).map((e) => (e.id === id ? { ...e, deleted: true, updatedAt: now.toISOString() } : e))
  return { ...data, extras }
}

function changeWeek(data: MenuData, now: Date, change: (week: Week) => Week): MenuData {
  const week = currentWeek(data)
  if (week === null) throw new MenuError(NO_WEEK)
  const next: Week = { ...change(week), updatedAt: now.toISOString() }
  return { ...data, weeks: data.weeks.map((w) => (w.id === WEEK_ID && w.deleted !== true ? next : w)) }
}

/** Puts an item on this week's list by name: a saved one, or a new one saved first with the shop and aisle given (and the id given). */
export function addExtraToWeek(data: MenuData, input: ExtraInput, now: Date, id: string): MenuData {
  const tidy = clean(input)
  const found = findByName(data, tidy.name)
  const extraId = found === undefined ? id : found.id
  const withExtra = found === undefined ? addExtra(data, tidy, now, id) : data
  return changeWeek(withExtra, now, (w) => ((w.extras ?? []).includes(extraId) ? w : { ...w, extras: [...(w.extras ?? []), extraId] }))
}

export function removeExtraFromWeek(data: MenuData, extraId: string, now: Date): MenuData {
  return changeWeek(data, now, (w) => ({ ...w, extras: (w.extras ?? []).filter((x) => x !== extraId) }))
}

/** Ticks a shopping list item (by `ingredientKey(name)`) as already at home, or puts it back on the list. */
export function toggleHave(data: MenuData, key: string, now: Date): MenuData {
  return changeWeek(data, now, (w) => {
    const have = w.have ?? []
    return { ...w, have: have.includes(key) ? have.filter((k) => k !== key) : [...have, key] }
  })
}
```

## Out of scope
The shopping list itself (`./shopping.ts`), the pages.
