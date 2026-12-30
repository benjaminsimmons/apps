import { useState, type FormEvent, type JSX } from 'react'
import { AISLES, AISLE_LABELS, type Aisle } from './types.ts'
import { checksDate } from './goesOff.ts'
import type { IngredientInput } from './ingredients.ts'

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
  /** False leaves out "Check its best-before date". */
  askDate?: boolean
}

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
      {props.askDate !== false && <div className="check">
        <input id={p + '-check-date'} type="checkbox" checked={checksDate({ ...fields })} onChange={(e) => setFields({ ...fields, checkDate: e.target.checked })} />
        <label htmlFor={p + '-check-date'}>Check its best-before date</label>
      </div>}
      <button type="submit">{props.submitLabel}</button>
    </form>
  )
}
