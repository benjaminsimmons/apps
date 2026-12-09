# planner ListTools.tsx

**File:** `src/planner/ListTools.tsx`
**Tests:** `tests/planner-ListTools.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
"List options" under a list's heading: rename the list, or delete it with a second click to confirm.

## Interface
```ts
import type { JSX } from 'react'
import type { PlannerList } from './types.ts'

export function ListTools(props: { list: PlannerList; onRename: (name: string) => boolean; onDelete: () => void }): JSX.Element
```

## Rules
- **folded**: a `<details className="list-tools">` with `<summary>` reading `List options`.
- **rename**: inside, a `<form>` with a visible `<label htmlFor="list-name">` reading `List name`, `<input id="list-name" type="text">` starting with the list's name, and `<button type="submit">` reading `Rename`. Submitting calls `preventDefault()` and `onRename(text)`.
- **delete-confirm**: then a `<button type="button">` reading `Delete list`. Clicking it does not delete; it shows a `<p>` reading `This deletes the list and all its tasks.` and a `<button type="button">` reading `Yes, delete this list`, which calls `onDelete()`, and a `<button type="button">` reading `Keep it`, which hides the confirmation again.

## Out of scope
Messages (the screen shows them), sharing lists.
