# planner DetailField.tsx

**File:** `src/planner/DetailField.tsx`
**Tests:** none
**Depends on:** `src/planner/types.ts`, `src/planner/detailDraft.ts`, `src/planner/customFields.ts`, `src/planner/CustomFieldInput.tsx`, `src/planner/DetailWhenFields.tsx`, `src/planner/DetailNotesFields.tsx`, `src/planner/DetailPlanFields.tsx`, `src/planner/DetailCodeFields.tsx`

## Purpose
One field of Task details, so the panel can show fields in any order. Tested through `DetailPanel`.

## Interface
```ts
export function DetailField(props: DetailFieldProps): JSX.Element | null
```

## Rules
- **built-in**: drawn by its group (`DetailWhenFields`, `DetailNotesFields` or `DetailPlanFields`) with `show` true for that field only.
- **custom**: a `custom:` field is a `CustomFieldInput`. Putting it back to its saved text takes it out of the draft.
- **unknown**: a field that is deleted, or that this version does not know, shows nothing.
- **code** ("Planner: link a task's spec cards and branch"): `code` draws `DetailCodeFields` with the `repo` prop.

## Out of scope
The order, and the steps.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  /** The GitHub repository from Settings, for the Spec cards and Branch links. */
=======
  /** The repository from Settings, for the Spec cards and Branch links. */
>>>>>>> REPLACE
```
