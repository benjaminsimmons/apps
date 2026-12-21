# planner customFields.ts

**File:** `src/planner/customFields.ts`
**Tests:** `tests/planner-customFields.test.ts`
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

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  { type: 'check', label: 'Check box' },
]
=======
  { type: 'check', label: 'Check box' },
  { type: 'link', label: 'Link' },
]
>>>>>>> REPLACE
<<<<<<< SEARCH
const MAX_OPTIONS = 200
/** Names Planner's own fields and spreadsheet columns use, so no two fields read the same. */
=======
const MAX_OPTIONS = 200
const MAX_LINK = 2000

/** The address as a link, or null for anything but a web page (javascript:, file: and the like), so a link can never run code. */
export function safeLink(value: unknown): string | null {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname !== '' ? url.href : null
  } catch {
    return null
  }
}

function readLink(name: string, text: string): string {
  // A bare address such as example.com, or localhost:3000 (a colon then a port is not a scheme), is taken as https.
  const full = /^[a-z][a-z0-9+.-]*:(?!\d+(?:[/?#]|$))/i.test(text) ? text : 'https://' + text
  if (full.length > MAX_LINK || /\s/.test(full) || safeLink(full) === null) throw new PlannerError(name + ': write a web address, such as https://example.com.')
  return full
}
/** Names Planner's own fields and spreadsheet columns use, so no two fields read the same. */
>>>>>>> REPLACE
<<<<<<< SEARCH
      throw new PlannerError(field.name + ': use yes or no.')
    case 'date':
=======
      throw new PlannerError(field.name + ': use yes or no.')
    case 'link': return readLink(field.name, text)
    case 'date':
>>>>>>> REPLACE
```
