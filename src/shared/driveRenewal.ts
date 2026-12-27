import { savedToken, SIGN_IN_ITEM, signInUrl, STORAGE_ITEM } from './driveSignIn.ts'
import type { KeyValueRemove } from './oneDriveSignIn.ts'

/** The Google account last used here, under the edition's prefix, so Google knows which one to renew. */
export const ACCOUNT_ITEM = 'drive-account'
/** Set from leaving to renew until Google has signed the person in, under the edition's prefix; while set, no renewal starts. */
export const RENEWAL_ITEM = 'drive-renewal'

/** Google's sign-in address for a renewal: Google shows no page, and sends back an error when it would have to ask something. */
export function renewalUrl(clientId: string, redirectUri: string, scope: string, state: string, account: string): string {
  return signInUrl(clientId, redirectUri, scope, state) + '&' + new URLSearchParams({ prompt: 'none', login_hint: account }).toString()
}

/** The account to renew now, or '' when a renewal must not start: Drive is not in use, the sign-in still works, the account is not known, or the last renewal was not answered with a sign-in. */
export function accountToRenew(kv: KeyValueRemove, prefix: string, now: number): string {
  if (kv.getItem(prefix + STORAGE_ITEM) !== 'drive' || savedToken(kv, prefix, now) !== '') return ''
  if (kv.getItem(prefix + RENEWAL_ITEM) !== null) return ''
  // With no sign-in ever saved here there is nothing to renew.
  if (kv.getItem(prefix + SIGN_IN_ITEM) === null) return ''
  return kv.getItem(prefix + ACCOUNT_ITEM) ?? ''
}

/** Notes that the page is leaving to renew. False when it could not be noted, and the page must then stay, or it could go round for ever. */
export function startRenewal(kv: KeyValueRemove, prefix: string): boolean {
  try {
    kv.setItem(prefix + RENEWAL_ITEM, 'asked')
    return kv.getItem(prefix + RENEWAL_ITEM) === 'asked'
  } catch {
    return false
  }
}

/** Reads and updates the note when Google's reply comes back. True when the reply answers a renewal, not the person's own press. */
export function endRenewal(kv: KeyValueRemove, prefix: string, now: number): boolean {
  const asked = kv.getItem(prefix + RENEWAL_ITEM) === 'asked'
  if (savedToken(kv, prefix, now) !== '') kv.removeItem(prefix + RENEWAL_ITEM)
  else if (asked) kv.setItem(prefix + RENEWAL_ITEM, 'refused')
  return asked
}

/** The person is signing in, or leaving Drive, themselves: the account may change, and any renewal is over. */
export function forgetRenewal(kv: KeyValueRemove, prefix: string): void {
  kv.removeItem(prefix + ACCOUNT_ITEM)
  kv.removeItem(prefix + RENEWAL_ITEM)
}
