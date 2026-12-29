/** Reads one file's text from a GitHub repository with a token, which may be private
 * ("Planner: merge a cloud session's copy from a private GitHub repo"). Any app can use it. */
import type { FetchLike, FetchReply } from './driveStore.ts'
import { GITHUB_API, GITHUB_UNREACHABLE } from './githubDiff.ts'

export const GITHUB_TOKEN_REFUSED = 'GitHub did not accept the token. Check it, and that it has not expired.'

/** GitHub answered, but would not let the token in: only a new token, or more rights for it, puts that right. */
export class GithubRefused extends Error {}

/** The file's text at `path` in `repo` (owner/name) on its default branch, or null when GitHub has no such file.
 * Each failure throws with a message to show; the token is never part of one. */
export async function readGithubFile(fetchFn: FetchLike, token: string, repo: string, path: string): Promise<string | null> {
  const name = repo.trim()
  if (!/^[\w.-]+\/[\w.-]+$/.test(name)) throw new Error('Write the repository as owner/name, for example octo-org/planner-data.')
  if (token.trim() === '') throw new Error('Paste a GitHub token that can read ' + name + ' first.')
  const url = GITHUB_API + name + '/contents/' + path.split('/').map(encodeURIComponent).join('/')
  let reply: FetchReply
  try {
    // Asks GitHub each time, so a copy just pushed shows at once; an unchanged file is not sent again.
    reply = await fetchFn(url, { cache: 'no-cache', headers: { Accept: 'application/vnd.github.raw', Authorization: 'Bearer ' + token.trim() } })
  } catch {
    throw new Error(GITHUB_UNREACHABLE)
  }
  if (reply.status === 404) return null
  if (reply.status === 401) throw new GithubRefused(GITHUB_TOKEN_REFUSED)
  if (reply.status === 403) throw new GithubRefused('The token cannot read ' + name + ', or GitHub\'s limit is used up for now.')
  if (reply.status === 429) throw new Error('GitHub\'s limit is used up for now. Try again within the hour.')
  if (!reply.ok) throw new Error('GitHub could not send the file (' + reply.status + '). Try again later.')
  return await reply.text()
}
