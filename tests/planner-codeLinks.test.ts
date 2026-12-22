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
})
