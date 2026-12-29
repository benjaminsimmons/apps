import { describe, expect, it } from 'vitest'
import type { FetchLike } from '../src/shared/driveStore.ts'
import { GITHUB_TOKEN_REFUSED, readGithubFile } from '../src/shared/githubFile.ts'
import { GITHUB_UNREACHABLE } from '../src/shared/githubDiff.ts'

/** A stand-in for GitHub answering one status and text; what was asked is kept. */
function github(status: number, text = '', asked: string[] = []): FetchLike {
  return async (url, init) => {
    asked.push(url + ' ' + JSON.stringify(init?.headers ?? {}) + ' ' + (init?.cache ?? ''))
    return { ok: status < 300, status, text: async () => text, json: async () => ({}) }
  }
}

describe('shared githubFile ("Planner: merge a cloud session\'s copy from a private GitHub repo")', () => {
  it('read: asks for the raw file with the token and gives its text', async () => {
    const asked: string[] = []
    expect(await readGithubFile(github(200, '{"version":1}', asked), ' tok ', ' octo-org/planner-data ', 'planner-cloud.json')).toBe('{"version":1}')
    expect(asked).toEqual(['https://api.github.com/repos/octo-org/planner-data/contents/planner-cloud.json {"Accept":"application/vnd.github.raw","Authorization":"Bearer tok"} no-cache'])
  })
  it('missing: a file GitHub does not have is null', async () => {
    expect(await readGithubFile(github(404), 'tok', 'octo-org/planner-data', 'planner-cloud.json')).toBeNull()
  })
  it('errors: each failure says what to do, never with the token, and a bad repository or no token asks nothing', async () => {
    const asked: string[] = []
    await expect(readGithubFile(github(200, '', asked), 'tok', 'not a repo', 'f.json')).rejects.toThrow('Write the repository as owner/name')
    await expect(readGithubFile(github(200, '', asked), ' ', 'octo-org/planner-data', 'f.json')).rejects.toThrow('Paste a GitHub token that can read octo-org/planner-data first.')
    expect(asked).toEqual([])
    await expect(readGithubFile(github(401), 'secret-tok', 'octo-org/planner-data', 'f.json')).rejects.toThrow(GITHUB_TOKEN_REFUSED)
    await expect(readGithubFile(github(403), 'secret-tok', 'octo-org/planner-data', 'f.json')).rejects.toThrow('The token cannot read octo-org/planner-data')
    await expect(readGithubFile(github(500), 'secret-tok', 'octo-org/planner-data', 'f.json')).rejects.toThrow('GitHub could not send the file (500)')
    await expect(readGithubFile(async () => { throw new Error('offline') }, 'tok', 'octo-org/planner-data', 'f.json')).rejects.toThrow(GITHUB_UNREACHABLE)
    const err = await readGithubFile(github(401), 'secret-tok', 'octo-org/planner-data', 'f.json').catch((e: Error) => e.message)
    expect(err).not.toContain('secret-tok')
  })
})
