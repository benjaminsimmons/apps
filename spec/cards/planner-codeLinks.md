# planner codeLinks.ts

**File:** `src/planner/codeLinks.ts`
**Tests:** `tests/planner-codeLinks.test.ts`
**Depends on:** none

## Purpose
The web addresses of a task's spec cards and branch in the repository set in Settings, on GitHub
("Planner: link a task's spec cards and branch") or Azure DevOps ("Branch links for Azure DevOps").

## Interface
```ts
export interface CodeLink {
  /** What the link reads, such as `planner-paste.md` or `planner-settings-stack`. */
  text: string
  href: string
}

export function repoName(text: string): string | null
export function cardNames(specCards: string): string[]
export function cardLinks(repo: string, branch: string, specCards: string): CodeLink[]
export function branchLink(repo: string, branch: string): CodeLink | null
```

## Rules
- **repo-name**: `repoName` reads a GitHub repository as `owner/name`, from `owner/name`, `github.com/owner/name` or `https://github.com/owner/name`, with or without `www.`, a trailing `/` or `.git`, after trimming. Owner and name are letters, digits, `.`, `_` or `-`. Anything else gives null. Examples: `' https://github.com/octo-org/planner.git/ '` gives `'octo-org/planner'`; `'planner'`, `'https://gitlab.com/a/b'` and `''` give null.
- **card-names**: `cardNames` splits the text into lines, trims each, and leaves out blank ones. A name with no `.` gets `.md` added. Example: `'planner-paste\n\n  styles.md '` gives `['planner-paste.md', 'styles.md']`.
- **card-links**: `cardLinks(repo, branch, specCards)` gives one link per card name, in order: `text` is the name and `href` is `'https://github.com/' + repo + '/blob/' + ref + '/spec/cards/' + name`, where `ref` is the trimmed branch, or `HEAD` (the repository's default branch) when the branch is blank. Each part of the branch and the name between `/` is passed through `encodeURIComponent`, so `feature/a b` becomes `feature/a%20b`.
- **branch-link**: `branchLink(repo, branch)` is null when the trimmed branch is blank; otherwise `text` is the trimmed branch and `href` is `'https://github.com/' + repo + '/tree/' + ref`, encoded as above.

- **azure-repo** ("Branch links for Azure DevOps"): before the GitHub forms, `repoName` reads an Azure DevOps address, after trimming, with `/^(?:https?:\/\/)?(?:[^@/]+@)?dev\.azure\.com\/([^/?#]+)\/([^/?#]+)\/_git\/([^/?#]+)\/?(?:[?#].*)?$/` (organisation, project, repository), or the older `/^(?:https?:\/\/)?([^./@]+)\.visualstudio\.com\/([^/?#]+)\/_git\/([^/?#]+)\/?(?:[?#].*)?$/` (the organisation is the first part of the host). Each of the three parts is passed through `decodeURIComponent` (a part that cannot be decoded gives null); the organisation must match `/^[a-zA-Z0-9._-]+$/` and the project and repository must be non-blank and hold no `/`. It gives `'dev.azure.com/' + org + '/' + project + '/_git/' + repo`, with the decoded parts. Example: `'https://contoso@dev.azure.com/contoso/Fabrikam%20Web/_git/planner/'` gives `'dev.azure.com/contoso/Fabrikam Web/_git/planner'`. Any text with `dev.azure.com` or `visualstudio.com` that does not match gives null.
- **azure-links**: when `repo` starts with `dev.azure.com/`, split it on `/` into `['dev.azure.com', org, project, '_git', name]`; the base is `'https://dev.azure.com/' + [org, project, '_git', name].map(encodeURIComponent).join('/')`. A card's `href` is `base + '?path=' + encodeURIComponent('/spec/cards/' + cardName)`, then `'&version=GB' + encodeURIComponent(branch)` when the trimmed branch is not blank. The branch link's `href` is `base + '?version=GB' + encodeURIComponent(branch)`. Otherwise the GitHub rules above apply unchanged.
- **one-host-check**: a small helper `azureBase(repo: string): string | null` (not exported) gives the base, or null for a GitHub `owner/name`; `cardLinks` and `branchLink` both use it.

## Out of scope
Checking that the cards or the branch exist.
