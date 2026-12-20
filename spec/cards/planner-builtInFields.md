# planner builtInFields.ts

**File:** `src/planner/builtInFields.ts`
**Tests:** none
**Depends on:** `src/planner/types.ts`

## Purpose
The built-in fields a layout can show, with their labels, in one place so layouts and custom field names can both use them.

## Interface
```ts
export const LAYOUT_FIELDS: { field: LayoutField; label: string; extras: boolean }[] = [
export const ALL_FIELDS: LayoutField[] = LAYOUT_FIELDS.map((f) => f.field)
```

## Rules
- **fields**: `list` `List`, `due` `Due date`, `remind` `Reminder`, `repeat` `Repeat`, `notes` `Notes`, `doneWhen` `Done when`, then with `extras` true `priority` `Priority`, `focus` `Focus plan`, `size` `Size`, `tokens` `Tokens`, then `steps` `Steps`.

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { LayoutField } from './types.ts'

/** Every built-in field a layout can show or hide, in the order Task details shows them. `extras` fields show only with the planning extras on. */
export const LAYOUT_FIELDS: { field: LayoutField; label: string; extras: boolean }[] = [
  { field: 'list', label: 'List', extras: false },
  { field: 'due', label: 'Due date', extras: false },
  { field: 'remind', label: 'Reminder', extras: false },
  { field: 'repeat', label: 'Repeat', extras: false },
  { field: 'notes', label: 'Notes', extras: false },
  { field: 'doneWhen', label: 'Done when', extras: false },
  { field: 'priority', label: 'Priority', extras: true },
  { field: 'focus', label: 'Focus plan', extras: true },
  { field: 'size', label: 'Size', extras: true },
  { field: 'tokens', label: 'Tokens', extras: true },
  { field: 'steps', label: 'Steps', extras: false },
]

/** Every built-in field, in that order. */
export const ALL_FIELDS: LayoutField[] = LAYOUT_FIELDS.map((f) => f.field)
```
