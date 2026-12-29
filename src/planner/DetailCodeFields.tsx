import type { JSX } from 'react'
import type { DetailFieldsProps } from './detailDraft.ts'
import { cardLinks, branchLink } from './codeLinks.ts'

export interface DetailCodeFieldsProps extends DetailFieldsProps {
  /** The repository from Settings, as `owner/name`; left out when none is set. */
  repo?: string
}
export function DetailCodeFields({ draft, set, show, repo }: DetailCodeFieldsProps): JSX.Element | null {
  if (!show('code')) return null

  const branch = repo === undefined ? null : branchLink(repo, draft.branch)
  const links = repo === undefined ? [] : [...cardLinks(repo, draft.branch, draft.specCards), ...(branch === null ? [] : [branch])]
  const typed = draft.specCards.trim() !== '' || draft.branch.trim() !== ''

  return (
    <>
      <label htmlFor="detail-spec-cards">Spec cards</label>
      <textarea 
        id="detail-spec-cards" 
        rows={3} 
        value={draft.specCards} 
        onChange={(e) => set({ specCards: e.target.value })} 
      />
      <label htmlFor="detail-branch">Branch</label>
      <input 
        id="detail-branch" 
        type="text" 
        value={draft.branch} 
        onChange={(e) => set({ branch: e.target.value })} 
      />
      {repo ? (
        typed && (
          <ul className="code-links" aria-label="Links to the code">
            {links.map((link, i) => (
              <li key={i}>
                <a href={link.href} target="_blank" rel="noreferrer">{link.text}</a>
              </li>
            ))}
          </ul>
        )
      ) : (
        typed && (
          <p className="hint">Set the repository in App Builder's Settings to link these.</p>
        )
      )}
    </>
  )
}
