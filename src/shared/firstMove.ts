import type { TextStore } from './storage.ts'
import { isOldName } from './oldNames.ts'

/** A remote store that, the first time it has no file, copies this browser's file into it. A file under an old name is only read. */
export function withFirstMove(remote: TextStore, local: TextStore): TextStore {
  return {
    ...remote,
    async read(name) {
      const text = await remote.read(name)
      if (text !== null) return text
      const kept = await local.read(name)
      if (kept !== null && !isOldName(name)) await remote.write(name, kept)
      return kept
    },
  }
}
