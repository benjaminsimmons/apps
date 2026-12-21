# planner bulkDescribe.ts

**File:** `src/planner/bulkDescribe.ts`
**Tests:** `tests/planner-bulkDescribe.test.ts`
**Depends on:** `src/planner/types.ts`, `src/planner/bulkTypes.ts`, `src/shared/records.ts`, `src/planner/bulkTaskFields.ts`

## Purpose
Each bulk change in plain words for the person to tick, and whether it starts ticked.

## Interface
```ts
export function describeBulk(action: BulkAction, data: PlannerData): string
export function startsTicked(action: BulkAction): boolean
```

## Rules
- **describe**: `describeBulk` names records by name (a task by its title, a list by its name), each in double quotes:
  - `addTask`: `Add "Milk" to "Shopping"`, plus `, due 2027-03-04` when it has `due`.
  - `editTask`: `Change "Milk": ` then `describeTaskFields(action, data)` joined with `, `, such as `rename it "Full cream milk"`, `no due date`, `star it`, `mark it done`, `size L`; empty (`''`) when there are no parts.
  - `setListArea`: `Put the list "Old" in the area "Home"`, or `Take the list "Old" out of its area` for null (or an area that is gone).
  - `moveTask`: `Move "Milk" to "Home"`. `deleteTask`: `Delete the task "Milk"`.
  - `addList`: `Add the list "Garden"`. `renameList`: `Rename the list "Home" to "House"`.
  - `deleteList`: `Delete the list "Old" and its 3 tasks`, counting its live tasks, done ones included (`and its 1 task` for one); with none, `Delete the empty list "Old"`.
  - `mergeLists`: `Merge the list "Old" into "Home", moving its 3 tasks`, counted the same way (`moving its 1 task`); with none, `Merge the empty list "Old" into "Home"`.
  - `mergeTasks`: `Merge "Milk" and "Bread" into "Shopping run"`: the merged titles joined with `, ` and the last two with ` and `.
  - `orderLists`: `Put the lists in this order: "Home", "Shopping", "Work"`.
- **ticked**: `startsTicked` is false for `deleteTask` and `deleteList`, so nothing is deleted unless the person ticks it; true for every other kind.

## Out of scope
The list of boxes, which is in `BulkView.tsx`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
import { live } from '../shared/records.ts'

=======
import { live } from '../shared/records.ts'
import { describeTaskFields } from './bulkTaskFields.ts'

>>>>>>> REPLACE
<<<<<<< SEARCH
      const parts: string[] = []
=======
      const parts = describeTaskFields(action, data)
      if (parts.length === 0) return ''
      return `Change "${taskTitle}": ${parts.join(', ')}`
    }
>>>>>>> REPLACE
<<<<<<< SEARCH
      if (action.title !== undefined) {
        parts.push(`rename it "${action.title}"`)
      }

      if (action.due === null) {
        parts.push('no due date')
      } else if (action.due !== undefined) {
        parts.push(`due ${action.due}`)
      }

      if (action.important !== undefined) {
        parts.push(action.important ? 'star it' : 'unstar it')
      }

      if (parts.length === 0) return ''

      return `Change "${taskTitle}": ${parts.join(', ')}`
=======
    case 'setListArea': {
      const listName = lists.get(action.list)
      if (!listName) return ''
      const area = data.areas.find((a) => a.id === action.area)
      return action.area === null || !area ? `Take the list "${listName}" out of its area` : `Put the list "${listName}" in the area "${area.name}"`
>>>>>>> REPLACE
```
