import type { KeyValue } from './storage.ts'
import { savedToken } from './driveSignIn.ts'

/** Gives the saved sign-in to each request, or calls `onMissing` and rejects when it has run out. */
export function tokenGetter(kv: KeyValue, prefix: string, item: string, now: () => number, onMissing: () => void, message: string): () => Promise<string> {
  return () => {
    const token = savedToken(kv, prefix, now(), item)
    if (token !== '') return Promise.resolve(token)
    onMissing()
    return Promise.reject(new Error(message))
  }
}
