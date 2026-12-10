import { useState } from 'react'
import type { JSX } from 'react'
import type { PlannerList } from './types.ts'

export function ListTools(props: { list: PlannerList; onRename: (name: string) => boolean; onDelete: () => void }): JSX.Element {
  const [isDeleting, setIsDeleting] = useState(false)
  const [ newName, setNewName ] = useState(props.list.name)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (props.onRename(newName)) {
      setNewName(props.list.name)
    }
  }

  return (
    <details className="list-tools">
      <summary>List options</summary>
      <form onSubmit={handleSubmit}>
        <label htmlFor="list-name">List name</label>
        <input 
          id="list-name" 
          type="text" 
          value={newName} 
          onChange={(e) => setNewName(e.target.value)} 
        />
        <button type="submit">Rename</button>
      </form>
      {isDeleting ? (
        <>
          <p>This deletes the list and all its tasks.</p>
          <button type="button" onClick={props.onDelete}>Yes, delete this list</button>
          <button type="button" onClick={() => setIsDeleting(false)}>Keep it</button>
        </>
      ) : (
        <button type="button" onClick={() => setIsDeleting(true)}>Delete list</button>
      )}
    </details>
  )
}
