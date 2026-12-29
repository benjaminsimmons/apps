import type { JSX } from 'react'

export interface CheckTableProps {
  name: string
  head: string[]
  rows: string[][]
}

/** A table that scrolls sideways when it is too wide; the first cell of each row names it. */
export function CheckTable({ name, head, rows }: CheckTableProps): JSX.Element {
  return (
    <div className="retirement-scroll" role="region" aria-label={name} tabIndex={0}>
      <table className="retirement-bands" aria-label={name}>
        <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row[0]}>{row.map((c, i) => (i === 0 ? <th key={head[i]} scope="row">{c}</th> : <td key={head[i]}>{c}</td>))}</tr>)}</tbody>
      </table>
    </div>
  )
}
