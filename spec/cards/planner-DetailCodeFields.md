# planner DetailCodeFields.tsx

**File:** `src/planner/DetailCodeFields.tsx`
**Tests:** `tests/planner-DetailCodeFields.test.tsx`
**Depends on:** `src/planner/detailDraft.ts`, `src/planner/codeLinks.ts`

## Purpose
The Spec cards and Branch fields of the Task details panel, with links that open them on GitHub
("Planner: link a task's spec cards and branch").

## Interface
```ts
import type { JSX } from 'react'
import type { DetailFieldsProps } from './detailDraft.ts'

export interface DetailCodeFieldsProps extends DetailFieldsProps {
  /** The GitHub repository from Settings, as `owner/name`; left out when none is set. */
  repo?: string
}
export function DetailCodeFields({ draft, set, show, repo }: DetailCodeFieldsProps): JSX.Element | null
```

## Rules
- **show**: when `show('code')` is false it returns `null`.
- **fields**: a `<label htmlFor="detail-spec-cards">` reading `Spec cards`, then a `<textarea id="detail-spec-cards" rows={3}>` holding `draft.specCards`; then a `<label htmlFor="detail-branch">` reading `Branch`, then an `<input id="detail-branch" type="text">` holding `draft.branch`. Each change calls `set` with only its own field: `{ specCards: text }` or `{ branch: text }`.
- **links**: when `repo` is given, the links are `cardLinks(repo, draft.branch, draft.specCards)` followed by `branchLink(repo, draft.branch)` when it is not null (from `./codeLinks.ts`). When there is at least one, a `<ul className="code-links" aria-label="Links on GitHub">` follows the fields, one `<li>` per link holding `<a href={link.href} target="_blank" rel="noreferrer">` with `link.text`.
- **no-repo**: when `repo` is not given and `draft.specCards` or `draft.branch` is not blank, a `<p className="hint">` reading `Set the GitHub repository in Settings to link these.` follows the fields instead.

## Shape
The links are made exactly like this, so a missing branch link is left out with its type narrowed (never `.filter(Boolean)`, which leaves `link` possibly null):
```tsx
const branch = repo === undefined ? null : branchLink(repo, draft.branch)
const links = repo === undefined ? [] : [...cardLinks(repo, draft.branch, draft.specCards), ...(branch === null ? [] : [branch])]
const typed = draft.specCards.trim() !== '' || draft.branch.trim() !== ''
```
```tsx
return (
  <>
    <label htmlFor="detail-spec-cards">Spec cards</label>
    <textarea id="detail-spec-cards" rows={3} value={draft.specCards} onChange={(e) => set({ specCards: e.target.value })} />
    <label htmlFor="detail-branch">Branch</label>
    <input id="detail-branch" type="text" value={draft.branch} onChange={(e) => set({ branch: e.target.value })} />
    {/* the links, or the hint */}
  </>
)
```

## Out of scope
Checking that the cards or the branch exist.
