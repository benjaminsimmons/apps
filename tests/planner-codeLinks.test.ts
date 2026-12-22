import { describe, expect, it } from 'vitest'
import { branchLink, cardLinks, cardNames, repoName } from '../src/planner/codeLinks.ts'

// "Planner: link a task's spec cards and branch"
describe('planner codeLinks', () => {
  it('repo-name', () => {
    expect(repoName(' https://github.com/octo-org/planner.git/ ')).toBe('octo-org/planner')
    expect(repoName('octo-org/planner')).toBe('octo-org/planner')
    expect(repoName('github.com/a_b/c.d-e')).toBe('a_b/c.d-e')
    expect(repoName('https://www.github.com/a/b/')).toBe('a/b')
    for (const bad of ['planner', 'https://gitlab.com/a/b', '', 'a/b/c', 'a b/c']) expect(repoName(bad), bad).toBeNull()
  })
  it('card-names', () => {
    expect(cardNames('planner-paste\n\n  styles.md ')).toEqual(['planner-paste.md', 'styles.md'])
    expect(cardNames('  \n')).toEqual([])
  })
  it('card-links', () => {
    expect(cardLinks('octo/planner', '', 'planner-paste')).toEqual([
      { text: 'planner-paste.md', href: 'https://github.com/octo/planner/blob/HEAD/spec/cards/planner-paste.md' },
    ])
    expect(cardLinks('octo/planner', ' feature/a b ', 'x.md\ny')).toEqual([
      { text: 'x.md', href: 'https://github.com/octo/planner/blob/feature/a%20b/spec/cards/x.md' },
      { text: 'y.md', href: 'https://github.com/octo/planner/blob/feature/a%20b/spec/cards/y.md' },
    ])
  })
  it('branch-link', () => {
    expect(branchLink('octo/planner', '  ')).toBeNull()
    expect(branchLink('octo/planner', ' planner-settings-stack ')).toEqual({ text: 'planner-settings-stack', href: 'https://github.com/octo/planner/tree/planner-settings-stack' })
    expect(branchLink('octo/planner', 'a/b#c')).toEqual({ text: 'a/b#c', href: 'https://github.com/octo/planner/tree/a/b%23c' })
  })
  it('azure-repo: an Azure DevOps repository address is kept as dev.azure.com/<organisation>/<project>/_git/<repository>', () => {
    // "Branch links for Azure DevOps"
    expect(repoName(' https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner ')).toBe('dev.azure.com/contoso/Fabrikam Web/_git/planner')
    expect(repoName('https://contoso@dev.azure.com/contoso/Fabrikam%20Web/_git/planner/')).toBe('dev.azure.com/contoso/Fabrikam Web/_git/planner')
    expect(repoName('dev.azure.com/contoso/Fabrikam Web/_git/planner?path=/spec&version=GBmain')).toBe('dev.azure.com/contoso/Fabrikam Web/_git/planner')
    expect(repoName('https://contoso.visualstudio.com/Fabrikam%20Web/_git/planner')).toBe('dev.azure.com/contoso/Fabrikam Web/_git/planner')
    for (const bad of ['https://dev.azure.com/contoso/Web/planner', 'https://dev.azure.com/contoso/_git/planner', 'https://dev.azure.com/con toso/Web/_git/planner', 'https://dev.azure.com/contoso/Web/_git/%E0%A4%A']) expect(repoName(bad), bad).toBeNull()
  })
  it('azure-links: on Azure DevOps a card opens by its path and a branch by its version; GitHub links are unchanged', () => {
    expect(cardLinks('dev.azure.com/contoso/Fabrikam Web/_git/planner', ' feature/a b ', 'x')).toEqual([
      { text: 'x.md', href: 'https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner?path=%2Fspec%2Fcards%2Fx.md&version=GBfeature%2Fa%20b' },
    ])
    expect(cardLinks('dev.azure.com/contoso/Fabrikam Web/_git/planner', '', 'x.md')[0].href).toBe('https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner?path=%2Fspec%2Fcards%2Fx.md')
    expect(branchLink('dev.azure.com/contoso/Fabrikam Web/_git/planner', ' feature/a b ')).toEqual({ text: 'feature/a b', href: 'https://dev.azure.com/contoso/Fabrikam%20Web/_git/planner?version=GBfeature%2Fa%20b' })
    expect(branchLink('dev.azure.com/contoso/Fabrikam Web/_git/planner', ' ')).toBeNull()
    expect(branchLink('octo/planner', 'main')?.href).toBe('https://github.com/octo/planner/tree/main')
  })
})
