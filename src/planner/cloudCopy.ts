/** Where Planner finds the copy a Claude cloud session keeps, and the store that serves it
 * ("Planner: merge a cloud session's copy from a private GitHub repo"). A cloud session cannot write Ben's Drive files,
 * so it keeps planner-cloud.json in a private GitHub repository; Planner reads it with a read-only token kept in this
 * browser, and merges it as it merges Claude's copy. Planner never writes it. */
import type { KeyValue, TextStore } from '../shared/storage.ts'
import type { FetchLike } from '../shared/driveStore.ts'
import { readGithubFile } from '../shared/githubFile.ts'
import { CLOUD_FILE } from './agentCopies.ts'

/** The repository (owner/name) holding planner-cloud.json at its top, and a token that can read it. */
export interface CloudCopySettings { repo: string; token: string }

/** Where this browser keeps the settings. */
export const CLOUD_KEY = 'planner-cloud-copy'

/** The saved settings, or null when there are none or they cannot be read. */
export function loadCloud(kv: KeyValue): CloudCopySettings | null {
  try {
    const saved = JSON.parse(kv.getItem(CLOUD_KEY) ?? 'null') as Partial<CloudCopySettings> | null
    if (saved === null || typeof saved.repo !== 'string' || typeof saved.token !== 'string') return null
    if (saved.repo.trim() === '' || saved.token.trim() === '') return null
    return { repo: saved.repo.trim(), token: saved.token.trim() }
  } catch {
    return null
  }
}

/** Saves the settings, or with null forgets them. */
export function saveCloud(kv: KeyValue & { removeItem(key: string): void }, settings: CloudCopySettings | null): void {
  if (settings === null) kv.removeItem(CLOUD_KEY)
  else kv.setItem(CLOUD_KEY, JSON.stringify({ repo: settings.repo.trim(), token: settings.token.trim() }))
}

/** `store` with planner-cloud.json read from GitHub; every other file, and every write, goes to `store` unchanged.
 * With no settings it is `store` itself. A failed GitHub read throws, and the load skips the copy, as it skips any copy it cannot read. */
export function cloudStore(store: TextStore, settings: CloudCopySettings | null, fetchFn: FetchLike): TextStore {
  if (settings === null) return store
  return {
    ...store,
    read: (name) => (name === CLOUD_FILE ? readGithubFile(fetchFn, settings.token, settings.repo, CLOUD_FILE) : store.read(name)),
  }
}
