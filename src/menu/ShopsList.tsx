import { useState, type FormEvent, type JSX } from 'react'

export interface ShopsListProps {
  /** The shop list's names in order (`shopNames`). */
  shops: string[]
  /** True when the shop was added. */
  onAdd: (name: string) => boolean
  /** True when the shop was renamed. */
  onRename: (from: string, to: string) => boolean
  onMove: (name: string, step: -1 | 1) => void
  onDelete: (name: string) => void
}

/** The Settings section where the household's shops are added, renamed, put in order and removed. */
export function ShopsList(props: ShopsListProps): JSX.Element {
  const [editing, setEditing] = useState<string | null>(null)
  const [rename, setRename] = useState('')
  const [name, setName] = useState('')
  const startRename = (shop: string) => { setEditing(shop); setRename(shop) }
  const saveRename = (event: FormEvent) => {
    event.preventDefault()
    if (editing !== null && props.onRename(editing, rename)) setEditing(null)
  }
  const add = (event: FormEvent) => {
    event.preventDefault()
    if (props.onAdd(name)) setName('')
  }
  const last = props.shops.length - 1
  const row = (shop: string, i: number) => editing === shop ? (
    <li key={shop}>
      <form className="shop-rename" onSubmit={saveRename}>
        <label htmlFor="shop-rename">{'New name for ' + shop}</label>
        <input id="shop-rename" type="text" autoComplete="off" autoFocus value={rename} onChange={(e) => setRename(e.target.value)} />
        <button type="submit">Save name</button>
        <button type="button" className="secondary" onClick={() => setEditing(null)}>Cancel</button>
      </form>
    </li>
  ) : (
    <li key={shop}>
      <span className="name">{shop}</span>
      <button type="button" className="secondary" aria-label={'Move ' + shop + ' up'} disabled={i === 0} onClick={() => props.onMove(shop, -1)}>Up</button>
      <button type="button" className="secondary" aria-label={'Move ' + shop + ' down'} disabled={i === last} onClick={() => props.onMove(shop, 1)}>Down</button>
      <button type="button" className="secondary" aria-label={'Rename ' + shop} onClick={() => startRename(shop)}>Rename</button>
      <button type="button" className="secondary" aria-label={'Remove ' + shop} onClick={() => props.onDelete(shop)}>Remove</button>
    </li>
  )
  return (
    <section className="shops" aria-labelledby="shops-title">
      <h2 id="shops-title">Shops</h2>
      <p>Your shops, in the order you want them. They are offered in the Shop box of every ingredient and extra item, narrowing as you type. A shop you type there that is not on the list is added to it. Renaming a shop renames it on every ingredient and extra item that uses it; removing one leaves those as they are.</p>
      {props.shops.length === 0
        ? <p className="empty">No shops yet. Add one below, or type one in an ingredient's Shop box.</p>
        : <ol className="shop-list">{props.shops.map(row)}</ol>}
      <form className="shop-add" onSubmit={add}>
        <div className="field grow">
          <label htmlFor="new-shop">New shop</label>
          <input id="new-shop" type="text" autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <button type="submit">Add shop</button>
      </form>
    </section>
  )
}
