# planner customFields.ts

**File:** `src/planner/customFields.ts`
**Tests:** `tests/planner-customFields.test.ts`, `tests/planner-linkField.test.tsx`
**Depends on:** `src/planner/types.ts`, `src/planner/builtInFields.ts`, `src/planner/lists.ts`, `src/planner/dates.ts`, `src/planner/order.ts`

## Purpose
Fields a person makes and their values on tasks. Pure functions that return new data.

## Interface
```ts
export const FIELD_TYPES: { type: FieldType; label: string }[] = [
export type CustomChanges = Record<string, CustomValue | null>
export const customKey = (id: string): `custom:${string}` => `custom:${id}`
export function liveFields(data: PlannerData): CustomField[]
export function addField(data: PlannerData, name: string, type: FieldType, options: string[], id: string, now: Date): PlannerData
export function editField(data: PlannerData, fieldId: string, changes: { name?: string; options?: string[] }, now: Date): PlannerData
export function deleteField(data: PlannerData, fieldId: string, now: Date): PlannerData
export function orderFields(data: PlannerData, ids: string[], now: Date): PlannerData
export function checkCustom(data: PlannerData, was: Record<string, CustomValue> | undefined, changes: CustomChanges): CustomChanges
export function mergeCustom(was: Record<string, CustomValue> | undefined, checked: CustomChanges): Record<string, CustomValue> | undefined
export function valueText(field: CustomField, value: CustomValue | undefined): string
export function optionsFor(field: CustomField, value: CustomValue | undefined): string[]
```

## Rules
- **names**: needed, and not one used by a live field or by Planner's own fields and columns.
- **options**: trimmed, no blanks or repeats, at least one, at most 200 of 100 characters.
- **type**: never changes. A field of a type this version does not know is kept and not shown.
- **delete**: sets `deleted`; the tasks' values stay.
- **values**: read by type; a wrong one throws with the field's name. A removed option is allowed while the task still has it. A number too long to keep exactly is refused.
- **merge**: only the fields named change.
- **attachment**: `FIELD_TYPES` ends with `{ type: 'attachment', label: 'Attachments' }`. An attachment value (the folder's link or path, set by the attachment box) is kept trimmed as given; over 2,000 characters throws `<name>: that folder address is too long.`

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  { type: 'link', label: 'Link' },
]
=======
  { type: 'link', label: 'Link' },
  { type: 'attachment', label: 'Attachments' },
]
>>>>>>> REPLACE
<<<<<<< SEARCH
    case 'link': return readLink(field.name, text)
    case 'date':
=======
    case 'link': return readLink(field.name, text)
    case 'attachment':
      // The folder's link (Drive) or its path in the chosen folder, set by the attachment box.
      if (text.length > MAX_LINK) throw new PlannerError(field.name + ': that folder address is too long.')
      return text
    case 'date':
>>>>>>> REPLACE
```
