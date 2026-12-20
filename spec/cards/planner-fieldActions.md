# planner fieldActions.ts

**File:** `src/planner/fieldActions.ts`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/usePlanner.ts`, `src/planner/customFields.ts`

## Purpose
The actions on custom fields.

## Interface
```ts
export function fieldActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): FieldActions
```

## Rules
- **actions**: `addField`, `editField`, `deleteField` and `orderFields` each run one change from `customFields.ts` and return whether it was made.

## Out of scope
The screens.

## Exact code
Tested in a scratch copy; the runner applies it.

```
import type { FieldType } from './types.ts'
import type { Change } from './usePlanner.ts'
import { addField, deleteField, editField, orderFields } from './customFields.ts'

export interface FieldActions {
  /** `options` is used only for a drop-down. */
  addField(name: string, type: FieldType, options?: string[]): boolean
  editField(fieldId: string, changes: { name?: string; options?: string[] }): boolean
  deleteField(fieldId: string): boolean
  orderFields(ids: string[]): boolean
}

/** The actions on custom fields. Each runs one change and says whether it was made. */
export function fieldActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string): FieldActions {
  return {
    addField(name, type, options = []) {
      return run((data, now) => addField(data, name, type, options, newId(), now))
    },

    editField(fieldId, changes) {
      return run((data, now) => editField(data, fieldId, changes, now))
    },

    deleteField(fieldId) {
      return run((data, now) => deleteField(data, fieldId, now))
    },

    orderFields(ids) {
      return run((data, now) => orderFields(data, ids, now))
    },
  }
}
```
