# planner layouts.ts

**File:** `src/planner/layouts.ts`
**Tests:** `tests/planner-layouts.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/lists.ts`, `src/planner/builtInFields.ts`, `src/planner/customFields.ts`

## Purpose
Task layouts (Planner: named task screen layouts you can switch): a layout is a named set of the fields
Task details shows, such as "Dated work" with Due date, Reminder and Repeat, or "Checklist" with Notes and Steps.
Each list can pick one. Hiding a field only hides it: the task keeps its value.
The layouts are kept in `data.settings.layouts`; a list's pick is its `layoutId`. Pure functions that return new data.

## Interface
```ts
import type { LayoutField, PlannerData, TaskLayout } from './types.ts'

/** Every field a layout can show or hide, in the order Task details shows them. `extras` fields show only with the planning extras on. */
export const LAYOUT_FIELDS: { field: LayoutField; label: string; extras: boolean }[]
/** Every field, in that order: what a list with no layout shows. */
export const ALL_FIELDS: LayoutField[]

export function layouts(data: PlannerData): TaskLayout[]
export function addLayout(data: PlannerData, name: string, id: string): PlannerData
export function editLayout(data: PlannerData, layoutId: string, changes: { name?: string; fields?: LayoutField[] }): PlannerData
export function deleteLayout(data: PlannerData, layoutId: string, now: Date): PlannerData
export function setListLayout(data: PlannerData, listId: string, layoutId: string | null, now: Date): PlannerData
export function listLayout(data: PlannerData, listId: string): TaskLayout | null
export function shownFields(layout: TaskLayout | null): LayoutField[]
```

## Rules
- **fields**: `LAYOUT_FIELDS` is, in order: `list` `List`, `due` `Due date`, `remind` `Reminder`, `repeat` `Repeat`, `notes` `Notes`, `doneWhen` `Done when`, `priority` `Priority` (extras), `focus` `Focus plan` (extras), `size` `Size` (extras), `tokens` `Tokens` (extras), `steps` `Steps`. `extras` is true for exactly the four marked. `ALL_FIELDS` is the `field` of each, in the same order.
- **layouts**: `layouts(data)` is `data.settings.layouts`, or `[]` when it is left out.
- **add-layout**: `addLayout` checks the name with `checkName(name, 'layout', the names in layouts(data))` from `lists.ts` and adds `{ id, name, fields: ALL_FIELDS }` (a copy of the array) at the end of `data.settings.layouts`, keeping the other settings.
- **edit-layout**: `editLayout` changes the layout with that id. A `name` is checked with `checkName` against the other layouts' names (so a change of case alone is allowed). `fields` keeps only known fields, without repeats, put in `ALL_FIELDS` order whatever order they were given in. An unknown id returns the same data object (`===`).
- **delete-layout**: `deleteLayout` removes the layout from `data.settings.layouts`, and every list whose `layoutId` was that id gets `layoutId: null` and `updatedAt: now.toISOString()`. An unknown id returns the same data object.
- **list-layout**: `setListLayout` sets the list's `layoutId` (null for none) and its `updatedAt`. A list id that does not exist or is deleted, or a layout id that is not null and not in `layouts(data)`, returns the same data object.
- **pick**: `listLayout(data, listId)` is the layout whose id is that list's `layoutId`, or null when the list has none, the list is not found, or the layout no longer exists.
- **shown**: `shownFields(layout)` is `layout.fields`, or `ALL_FIELDS` when `layout` is null.
- **never-mutates**: no function changes its input.
- **custom**: the built-in fields live in `builtInFields.ts` and are passed on here. `layoutFields(fields)` is `LAYOUT_FIELDS` and then one entry per custom field (`customKey(id)`, its name, `extras` false). `shownFields(null, fields)` is all of them. A new layout starts with all of them.
- **order**: `editLayout` keeps the fields in the order given; that is the order on the form. A field it cannot show is kept only if the layout already had it.
- **place-shown**: `placeShown(all, shown)` puts the fields on screen in a new order and leaves every other one in its place.

## Shape
```ts
export function addLayout(data: PlannerData, name: string, id: string): PlannerData {
  const checked = checkName(name, 'layout', layouts(data).map((l) => l.name))
  return { ...data, settings: { ...data.settings, layouts: [...layouts(data), { id, name: checked, fields: [...ALL_FIELDS] }] } }
}
```

## Out of scope
The screens (Settings, List options and Task details use these), sharing layouts between people.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
    // Fields the layout already had that cannot show now, such as a deleted one, go last, so they are kept.
    const order = shownFields(null, liveFields(data))
    newLayout.fields = [...order.filter((f) => uniqueFields.includes(f)), ...uniqueFields.filter((f) => !order.includes(f) && oldLayout.fields.includes(f))]
=======
    // The order given is the order on the form. A field that cannot show now, such as a deleted one, is kept only if the layout had it.
    const known = shownFields(null, liveFields(data))
    newLayout.fields = uniqueFields.filter((f) => known.includes(f) || oldLayout.fields.includes(f))
>>>>>>> REPLACE
<<<<<<< SEARCH
/** The fields a layout shows; with none, every built-in field and then every custom one. */
=======
/** `all` with the fields on screen put in the order of `shown`; every other field keeps its place. */
export function placeShown(all: LayoutField[], shown: LayoutField[]): LayoutField[] {
  const next = [...shown]
  return all.map((f) => (shown.includes(f) ? next.shift() ?? f : f))
}

/** The fields a layout shows, in order; with none, every built-in field and then every custom one. */
>>>>>>> REPLACE
```
