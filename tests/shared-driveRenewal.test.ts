import { describe, expect, it } from 'vitest'
import { ACCOUNT_ITEM, accountToRenew, endRenewal, forgetRenewal, renewalUrl, RENEWAL_ITEM, startRenewal } from '../src/shared/driveRenewal.ts'
import { saveSignIn, STORAGE_ITEM } from '../src/shared/driveSignIn.ts'

const P = 'apps:'
const NOW = 10_000_000
function store(fails = false) {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (k: string) => items.get(k) ?? null,
    setItem: (k: string, v: string) => { if (fails) throw new Error('full'); items.set(k, v) },
    removeItem: (k: string) => { items.delete(k) },
  }
}
function runOut() {
  const kv = store()
  kv.setItem(P + STORAGE_ITEM, 'drive')
  kv.setItem(P + ACCOUNT_ITEM, 'me@example.com')
  saveSignIn(kv, P, 'old', NOW - 1)
  return kv
}

describe('driveRenewal', () => {
  it('url: asks Google to answer without showing a page, for the account last used', () => {
    const q = new URL(renewalUrl('id', 'https://x.test/apps/', 'scope', '#/planner', 'me+a@example.com')).searchParams
    expect(q.get('prompt')).toBe('none')
    expect(q.get('login_hint')).toBe('me+a@example.com')
    expect(q.get('state')).toBe('#/planner')
    expect(q.get('response_type')).toBe('token')
  })
  it('when: only for Drive, once its sign-in has run out, with the account known', () => {
    expect(accountToRenew(runOut(), P, NOW)).toBe('me@example.com')
    const works = runOut(); saveSignIn(works, P, 'new', NOW + 3_600_000)
    expect(accountToRenew(works, P, NOW)).toBe('')
    const folder = runOut(); folder.setItem(P + STORAGE_ITEM, 'folder')
    expect(accountToRenew(folder, P, NOW)).toBe('')
    const unknown = runOut(); unknown.removeItem(P + ACCOUNT_ITEM)
    expect(accountToRenew(unknown, P, NOW)).toBe('')
    const never = runOut(); never.removeItem(P + 'drive-sign-in')
    expect(accountToRenew(never, P, NOW)).toBe('')
  })
  it('no-loop: once asked, or refused, it does not ask again until the person has signed in', () => {
    const kv = runOut()
    expect(startRenewal(kv, P)).toBe(true)
    expect(accountToRenew(kv, P, NOW)).toBe('')
    expect(endRenewal(kv, P, NOW)).toBe(true)
    expect(kv.items.get(P + RENEWAL_ITEM)).toBe('refused')
    expect(accountToRenew(kv, P, NOW)).toBe('')
    saveSignIn(kv, P, 'new', NOW + 3_600_000)
    expect(endRenewal(kv, P, NOW)).toBe(false)
    expect(accountToRenew(kv, P, NOW + 4_000_000)).toBe('me@example.com')
  })
  it('no-loop: a sign-in that comes back already run out counts as refused', () => {
    const kv = runOut()
    startRenewal(kv, P)
    saveSignIn(kv, P, 'short', NOW + 30_000)
    endRenewal(kv, P, NOW)
    expect(accountToRenew(kv, P, NOW)).toBe('')
  })
  it('no-loop: the page stays when leaving cannot be noted', () => {
    expect(startRenewal(store(true), P)).toBe(false)
  })
  it('forget: the account and any renewal go', () => {
    const kv = runOut(); startRenewal(kv, P); forgetRenewal(kv, P)
    expect([kv.items.has(P + ACCOUNT_ITEM), kv.items.has(P + RENEWAL_ITEM)]).toEqual([false, false])
  })
})
