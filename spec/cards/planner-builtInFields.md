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
- **code** ("Planner: link a task's spec cards and branch"): `{ field: 'code', label: 'Spec cards and branch', extras: true }` comes after `tokens` and before `steps`.

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  { field: 'tokens', label: 'Tokens', extras: true },
  { field: 'steps', label: 'Steps', extras: false },
=======
  { field: 'tokens', label: 'Tokens', extras: true },
  { field: 'code', label: 'Spec cards and branch', extras: true },
  { field: 'steps', label: 'Steps', extras: false },
>>>>>>> REPLACE
```
