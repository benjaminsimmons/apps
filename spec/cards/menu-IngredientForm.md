# menu IngredientForm.tsx

**File:** `src/menu/IngredientForm.tsx`
**Tests:** `tests/menu-IngredientForm.test.tsx`
**Depends on:** `src/menu/types.ts`, `src/menu/meals.ts`

## Purpose
The four boxes for one ingredient: what it is, how much, which shop, and which aisle. Used both to add an
ingredient to a meal and to change one.

## Interface
```ts
import type { JSX } from 'react'
import type { IngredientInput } from './meals.ts'

export interface IngredientFormProps {
  /** Starts every field id, so two forms on one page never share ids. Example: `new-ingredient`. */
  idPrefix: string
  start: IngredientInput
  /** Shop names already used, offered as suggestions in the Shop box. */
  shops: string[]
  submitLabel: string
  /** True when the ingredient was saved. */
  onSave: (input: IngredientInput) => boolean
  /** When true, the boxes go back to `start` after a save that worked (for adding several in a row). */
  resetOnSave: boolean
}

export function IngredientForm(props: IngredientFormProps): JSX.Element
```

## Rules
- **form**: a `<form className="ingredient-form">` holding four `<div className="field">`s, each with a visible `<label htmlFor>` and its box, then `<button type="submit">` reading `submitLabel`, exactly as in the Shape.
- **fields**: `Ingredient` (`<input id={idPrefix + '-name'} type="text" autoComplete="off">`), `Amount` (`<input id={idPrefix + '-amount'} type="text" autoComplete="off">`), `Shop` (`<input id={idPrefix + '-shop'} type="text" autoComplete="off" list={idPrefix + '-shops'}>` followed by `<datalist id={idPrefix + '-shops'}>` with one `<option value={shop}>` per shop) and `Aisle` (`<select id={idPrefix + '-aisle'}>` with one `<option value={aisle}>` per `AISLES`, showing `AISLE_LABELS[aisle]`), starting from `start`. No `required` attribute, so the app's own messages show.
- **save**: submitting calls `preventDefault()` and `onSave` with the four values as they are in the boxes (the data module trims them). When `onSave` returns true and `resetOnSave` is true, every box goes back to `start`.
- **keep**: when `onSave` returns false, or `resetOnSave` is false, the boxes keep what was typed.

## Shape
```tsx
import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle } from './types.ts'
import type { IngredientInput } from './meals.ts'

export function IngredientForm(props: IngredientFormProps): JSX.Element {
  const [fields, setFields] = useState<IngredientInput>(props.start)
  const p = props.idPrefix
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (props.onSave(fields) && props.resetOnSave) setFields(props.start)
  }
  return (
    <form className="ingredient-form" onSubmit={submit}>
      <div className="field">
        <label htmlFor={p + '-name'}>Ingredient</label>
        <input id={p + '-name'} type="text" autoComplete="off" value={fields.name} onChange={(e) => setFields({ ...fields, name: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={p + '-amount'}>Amount</label>
        <input id={p + '-amount'} type="text" autoComplete="off" value={fields.amount} onChange={(e) => setFields({ ...fields, amount: e.target.value })} />
      </div>
      <div className="field">
        <label htmlFor={p + '-shop'}>Shop</label>
        <input id={p + '-shop'} type="text" autoComplete="off" list={p + '-shops'} value={fields.shop} onChange={(e) => setFields({ ...fields, shop: e.target.value })} />
        <datalist id={p + '-shops'}>{props.shops.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <div className="field">
        <label htmlFor={p + '-aisle'}>Aisle</label>
        <select id={p + '-aisle'} value={fields.aisle} onChange={(e) => setFields({ ...fields, aisle: e.target.value as Aisle })}>
          {AISLES.map((a) => <option key={a} value={a}>{AISLE_LABELS[a]}</option>)}
        </select>
      </div>
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
```

## Out of scope
Checking the values (the data module does that and the page shows its message).
