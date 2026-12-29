import { useState, type JSX } from 'react'

export interface RepoFormProps {
  /** The repository for task links (GitHub or Azure DevOps), as `owner/name`. */
  repo?: string
  /** Saves the repository, or removes it when blank; false when it could not be read. */
  onRepo: (text: string) => boolean
}

/** The Code links section of Settings. */
export function RepoForm({ repo, onRepo }: RepoFormProps): JSX.Element {
  const [status, setStatus] = useState('')
  return (
    <section aria-labelledby="code-title">
      <h2 id="code-title">Code links</h2>
      <p>With the planning extras on, a task's details have Spec cards and Branch. Name the repository they are in, on GitHub (owner/name, or its address) or Azure DevOps (its address), and each card and the branch becomes a link that opens it, here and in Planner.</p>
      <form className="repo-form" onSubmit={(e) => {
        e.preventDefault()
        const text = (e.currentTarget.querySelector('input') as HTMLInputElement).value
        if (onRepo(text)) setStatus(text.trim() === '' ? 'Repository removed.' : 'Repository saved.')
        else setStatus('')
      }}>
        <label htmlFor="repo">Repository</label>
        <input id="repo" type="text" autoComplete="off" placeholder="owner/name" defaultValue={repo ?? ''} />
        <button type="submit">Save repository</button>
        {status !== '' && <p role="status">{status}</p>}
      </form>
    </section>
  )
}
