import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { branchDiff, DIFF_LIMIT, GITHUB_FILE_LIMIT, GITHUB_LIMIT, GITHUB_UNREACHABLE } from '../src/shared/githubDiff.ts'

/** A stand-in for GitHub: each address answers its status and body; the addresses asked are kept. */
function github(answers: Record<string, [number, unknown]>, asked: string[] = []): FetchLike {
  return async (url, init) => {
    asked.push(url + ' ' + JSON.stringify(init?.headers ?? {}))
    const [status, body] = answers[url] ?? [404, {}]
    return { ok: status < 300, status, text: async () => '', json: async () => body }
  }
}
const REPO = 'https://api.github.com/repos/octo-org/planner'
const files = [
  { filename: 'src/planner/AgentsPage.tsx', status: 'added', additions: 2, deletions: 0, patch: '@@ -0,0 +1,2 @@\n+one\n+two' },
  { filename: 'public/icon.png', status: 'modified', additions: 0, deletions: 0 },
]

describe('shared githubDiff ("Planner: Gemini reviews a task\'s branch diff")', () => {
  it('diff: reads the branch against the default branch from the public repository, with no token, as one text', async () => {
    const asked: string[] = []
    const text = await branchDiff(github({ [REPO]: [200, { default_branch: 'integration' }], [REPO + '/compare/integration...ai-dev-planner']: [200, { files }] }, asked), 'octo-org/planner', ' ai-dev-planner ')
    expect(text).toBe('Changes on ai-dev-planner against integration, 2 files:\n\n--- src/planner/AgentsPage.tsx (added, +2 -0)\n@@ -0,0 +1,2 @@\n+one\n+two\n\n'
      + '--- public/icon.png (modified, +0 -0)\n(GitHub shows no text diff for this file: it is binary, or too large, and was not reviewed.)')
    expect(asked.every((a) => !a.includes('Authorization'))).toBe(true)
  })
  it('errors: each failure says what to do, and nothing is asked of GitHub for Azure DevOps or a blank branch', async () => {
    const asked: string[] = []
    await expect(branchDiff(github({}, asked), 'dev.azure.com/org/p/_git/r', 'b')).rejects.toThrow('Gemini can read a branch only from a public GitHub repository.')
    await expect(branchDiff(github({}, asked), 'octo-org/planner', ' ')).rejects.toThrow('Write the task\'s branch first')
    expect(asked).toEqual([])
    await expect(branchDiff(github({}), 'octo-org/planner', 'b')).rejects.toThrow('GitHub shows no repository octo-org/planner: it may be private, or the name may be wrong.')
    await expect(branchDiff(github({ [REPO]: [200, { default_branch: 'main' }] }), 'octo-org/planner', 'gone')).rejects.toThrow('GitHub shows no branch gone in octo-org/planner.')
    await expect(branchDiff(github({ [REPO]: [403, {}] }), 'octo-org/planner', 'b')).rejects.toThrow(GITHUB_LIMIT)
    await expect(branchDiff(async () => { throw new Error('offline') }, 'octo-org/planner', 'b')).rejects.toThrow(GITHUB_UNREACHABLE)
    await expect(branchDiff(github({ [REPO]: [200, { default_branch: 'main' }], [REPO + '/compare/main...b']: [200, { files: [] }] }), 'octo-org/planner', 'b')).rejects.toThrow('The branch b changes nothing against main.')
  })
  it('limit: a diff longer than the limit is cut there, saying so', async () => {
    const big = [{ filename: 'a.ts', status: 'modified', additions: 1, deletions: 0, patch: 'x'.repeat(DIFF_LIMIT + 10) }]
    const text = await branchDiff(github({ [REPO]: [200, { default_branch: 'main' }], [REPO + '/compare/main...b']: [200, { files: big }] }), 'octo-org/planner', 'b')
    expect(text.endsWith('(The diff is cut here: it is longer than ' + DIFF_LIMIT + ' characters.)')).toBe(true)
    expect(text.length).toBeLessThan(DIFF_LIMIT + 100)
    const many = Array.from({ length: GITHUB_FILE_LIMIT }, (_, i) => ({ filename: 'f' + i + '.ts', status: 'modified', additions: 1, deletions: 0, patch: '+' }))
    const listed = await branchDiff(github({ [REPO]: [200, { default_branch: 'main' }], [REPO + '/compare/main...b']: [200, { files: many }] }), 'octo-org/planner', 'b')
    expect(listed.endsWith('(GitHub lists only the first 300 files: any after them were not reviewed.)')).toBe(true)
  })
})
