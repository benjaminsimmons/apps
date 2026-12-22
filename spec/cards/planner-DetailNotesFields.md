# planner DetailNotesFields.tsx

**File:** `src/planner/DetailNotesFields.tsx`
**Tests:** `tests/planner-DetailNotesFields.test.tsx`
**Depends on:** `src/planner/detailDraft.ts`, `src/planner/types.ts`, `src/planner/waiting.ts`

## Purpose
The Notes and Done when fields of the Task details panel.

## Interface
```ts
export interface DetailNotesFieldsProps extends DetailFieldsProps {
  /** Opens the notes over the whole screen. */
  onFull: () => void
}
export function DetailNotesFields({ draft, set, show, onFull }: DetailNotesFieldsProps): JSX.Element
```

## Rules
- **show**: a field is there only when `show(<its key>)` is true. Each change calls `set` with only its own field.
- **notes**: the Notes box grows with its text from 3 lines up to 20, then scrolls (`rows` from the line count, and the `notes-box` style).
- **waiting** ("Show what Claude is waiting for me to review and approve"): with `show('waiting')`, a select `#detail-waiting` labelled "Waiting for you", with Nothing (`''`) then each of `WAITING`, that sets the draft's `waiting`.

- **waiting-for-you** ("Planner: name the waiting page for whoever uses Planner"): the `waiting` select is labelled "Waiting for you".

## Out of scope
Saving, which is in `DetailPanel.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
          <label htmlFor="detail-waiting">Waiting for Ben</label>
=======
          <label htmlFor="detail-waiting">Waiting for you</label>
>>>>>>> REPLACE
```
