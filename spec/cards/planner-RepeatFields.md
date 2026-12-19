# planner RepeatFields.tsx

**File:** `src/planner/RepeatFields.tsx`
**Tests:** `tests/planner-RepeatFields.test.tsx`
**Depends on:** `src/planner/types.ts`

## Purpose
The boxes for a custom repeat in a task's details ("Add a custom repeat schedule eg  every x days. Or every mon wed fri"), as in Microsoft To Do: a number, a unit and, for weeks, the weekdays.

## Interface
```ts
import type { JSX } from 'react'
import type { RepeatRule } from './types.ts'

export function RepeatFields(props: { rule: RepeatRule; onChange: (rule: RepeatRule) => void }): JSX.Element
```

## Rules
- **every**: a visible label `Repeat every` for a number box, 1 to 99. An emptied box is `every: 0`, shown as an empty box; saving then says what is wrong.
- **unit**: a select with the `aria-label` `Repeat unit` and the options `days` `Days`, `weeks` `Weeks`, `months` `Months`, `years` `Years`. Picking a unit other than weeks leaves `days` out of the new rule.
- **weekdays**: only when the unit is weeks, a tick box for each weekday, Monday first. Ticking or unticking one calls `onChange` with the rule's `days` in order, Monday (1) to Sunday (7).

## Shape
The whole file, exactly:
```tsx
import type { JSX } from 'react'
import type { RepeatRule } from './types.ts'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function RepeatFields(props: { rule: RepeatRule; onChange: (rule: RepeatRule) => void }): JSX.Element {
  const { rule, onChange } = props
  const days = rule.days ?? []
  const setUnit = (unit: RepeatRule['unit']) => onChange(unit === 'weeks' ? { every: rule.every, unit, days } : { every: rule.every, unit })
  const setDay = (day: number, on: boolean) =>
    onChange({ ...rule, days: [...days.filter((d) => d !== day), ...(on ? [day] : [])].sort((a, b) => a - b) })
  return (
    <div className="repeat-custom">
      <label htmlFor="repeat-every">Repeat every</label>
      <div className="repeat-every">
        <input id="repeat-every" type="number" min={1} max={99} inputMode="numeric"
          value={rule.every === 0 ? '' : rule.every} onChange={(e) => onChange({ ...rule, every: Number(e.target.value) })} />
        <select aria-label="Repeat unit" value={rule.unit} onChange={(e) => setUnit(e.target.value as RepeatRule['unit'])}>
          <option value="days">Days</option>
          <option value="weeks">Weeks</option>
          <option value="months">Months</option>
          <option value="years">Years</option>
        </select>
      </div>
      {rule.unit === 'weeks' && (
        <div className="repeat-days" role="group" aria-label="Repeat on">
          {DAYS.map((name, i) => (
            <label key={name}>
              <input type="checkbox" checked={days.includes(i + 1)} onChange={(e) => setDay(i + 1, e.target.checked)} />
              {name}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
```

## Out of scope
Saving, checking the number (tasks.ts does that), the Repeat drop-down itself.
