/** Reads a branch's changes from a public GitHub repository, with no token: what the branch changes against the
 * repository's default branch, as one diff text ("Planner: Gemini reviews a task's branch diff"). */
import type { FetchLike, FetchReply } from './driveStore.ts'

export const GITHUB_API = 'https://api.github.com/repos/'
export const GITHUB_UNREACHABLE = 'Could not reach GitHub. Check your internet connection and try again.'
export const GITHUB_LIMIT = 'GitHub\'s limit for reading without signing in is used up for now. Try again within the hour.'
/** The most files GitHub's compare lists; a branch changing more is cut there by GitHub. */
export const GITHUB_FILE_LIMIT = 300
/** The most diff text sent on, so one review stays within what Gemini reads. */
export const DIFF_LIMIT = 100_000

type Raw = Record<string, unknown>
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)

async function getJson(fetchFn: FetchLike, url: string, missing: string): Promise<Raw> {
  let reply: FetchReply
  try {
    reply = await fetchFn(url, { headers: { Accept: 'application/vnd.github+json' } })
  } catch {
    throw new Error(GITHUB_UNREACHABLE)
  }
  if (reply.status === 403 || reply.status === 429) throw new Error(GITHUB_LIMIT)
  if (reply.status === 404) throw new Error(missing)
  if (!reply.ok) throw new Error('GitHub could not answer (' + reply.status + '). Try again later.')
  const body = await reply.json().catch(() => null)
  if (!isRaw(body)) throw new Error('GitHub sent an answer App Builder cannot read.')
  return body
}

/** One file's part of the diff: a header with its name, how it changed and its line counts, then its patch. */
function fileText(f: Raw): string {
  const head = '--- ' + String(f.filename) + ' (' + String(f.status) + ', +' + String(f.additions ?? 0) + ' -' + String(f.deletions ?? 0) + ')'
  return head + '\n' + (typeof f.patch === 'string' ? f.patch : '(GitHub shows no text diff for this file: it is binary, or too large, and was not reviewed.)')
}

/** The diff of `branch` against the default branch of the public GitHub repository `repo` (owner/name). A repository
 * on Azure DevOps, a blank branch, a branch or repository GitHub does not show, and GitHub's limit each throw with a
 * message to show. A diff over `DIFF_LIMIT` characters is cut there, saying so. */
export async function branchDiff(fetchFn: FetchLike, repo: string, branch: string): Promise<string> {
  if (repo.startsWith('dev.azure.com/')) throw new Error('Gemini can read a branch only from a public GitHub repository.')
  if (branch.trim() === '') throw new Error('Write the task\'s branch first, under "Branch" in its details.')
  const info = await getJson(fetchFn, GITHUB_API + repo, 'GitHub shows no repository ' + repo + ': it may be private, or the name may be wrong.')
  const base = typeof info.default_branch === 'string' ? info.default_branch : 'main'
  const compare = await getJson(fetchFn, GITHUB_API + repo + '/compare/' + encodeURIComponent(base) + '...' + encodeURIComponent(branch.trim()),
    'GitHub shows no branch ' + branch.trim() + ' in ' + repo + '.')
  const files = Array.isArray(compare.files) ? compare.files.filter(isRaw) : []
  if (files.length === 0) throw new Error('The branch ' + branch.trim() + ' changes nothing against ' + base + '.')
  const more = files.length >= GITHUB_FILE_LIMIT ? '\n\n(GitHub lists only the first ' + GITHUB_FILE_LIMIT + ' files: any after them were not reviewed.)' : ''
  const text = 'Changes on ' + branch.trim() + ' against ' + base + ', ' + files.length + (files.length === 1 ? ' file' : ' files') + ':\n\n' + files.map(fileText).join('\n\n') + more
  return text.length > DIFF_LIMIT ? text.slice(0, DIFF_LIMIT) + '\n\n(The diff is cut here: it is longer than ' + DIFF_LIMIT + ' characters.)' : text
}
