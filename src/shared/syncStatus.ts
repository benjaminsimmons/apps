import { useSyncExternalStore } from 'react'

/** Why the chosen place does not have the latest: no internet, or it could not be reached or read. */
export type SyncProblem = '' | 'offline' | 'unreachable'

/** How saving to the chosen place stands, for the top bar and the lines above every page. */
export interface SyncStatus {
  /** Where the app syncs to, for example `Google Drive` or `your folder`; '' when it saves in this browser only. */
  place: string
  /** True while this device holds changes the chosen place has not had. */
  waiting: boolean
  syncing: boolean
  problem: SyncProblem
  /** Syncs now and gives a short note on how it went; null when there is nothing to sync to. */
  sync: (() => Promise<string>) | null
}

const NONE: SyncStatus = { place: '', waiting: false, syncing: false, problem: '', sync: null }
let status = NONE
let signIn: (() => void) | null = null
const listeners = new Set<() => void>()
const tell = () => { for (const listener of [...listeners]) listener() }

export function syncStatus(): SyncStatus {
  return status
}

export function setSyncStatus(next: SyncStatus): void {
  status = next
  tell()
}

export function clearSyncStatus(): void {
  setSyncStatus(NONE)
}

/** What signs in again when the sign-in has run out; null while it has not. The Sync button then does that first. */
export function setSyncSignIn(next: (() => void) | null): void {
  signIn = next
}

export function syncSignIn(): (() => void) | null {
  return signIn
}

let unkept: (() => boolean) | null = null

/** What tells whether the page holds a change this device has not kept yet; null when no app is open. */
export function setUnkept(next: (() => boolean) | null): void {
  unkept = next
}

/** True while leaving the page would lose a change. */
export function unkeptChange(): boolean {
  return unkept !== null && unkept()
}

export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore((onChange) => { listeners.add(onChange); return () => { listeners.delete(onChange) } }, syncStatus)
}
