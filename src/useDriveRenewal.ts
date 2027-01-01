import { useEffect, useLayoutEffect, useState } from 'react'
import { EDITION } from './shared/edition.ts'
import { returnState, siteUrl } from './shared/appAddress.ts'
import { savedToken } from './shared/driveSignIn.ts'
import { accountToRenew, renewalUrl, startRenewal } from './shared/driveRenewal.ts'
import { markSignIn } from './shared/oneDriveSignIn.ts'
import { watchQuiet } from './shared/quietMoment.ts'
import { unkeptChange } from './shared/syncStatus.ts'
import { GOOGLE_CLIENT_ID, nav, SIGN_IN_SCOPE } from './appConfig.ts'

/** Google answers in a second or two; after this long the page has not left, so Reconnect Google Drive shows again. */
export const RENEWAL_WAIT_MS = 10_000

const account = () => (window.navigator.onLine ? accountToRenew(window.localStorage, EDITION.prefix, Date.now()) : '')

/** Leaves for Google to renew the sign-in, when it has run out and may be renewed. True when the page is leaving. */
function leaveToRenew(): boolean {
  const who = account()
  if (who === '' || !startRenewal(window.localStorage, EDITION.prefix)) return false
  markSignIn(window.localStorage, EDITION.prefix, 'drive')
  nav.replace(renewalUrl(GOOGLE_CLIENT_ID, siteUrl(), SIGN_IN_SCOPE, returnState(window.location.pathname, window.location.hash), who))
  return true
}

/**
 * Renews a Google Drive sign-in that has run out, by going to Google and straight back with nothing to press: when the app
 * opens, unless it has `justBack` from a sign-in, and later only at a quiet moment. `onSignedIn` runs when another tab has
 * renewed it. True while the page is leaving.
 */
export function useDriveRenewal(justBack: boolean, onSignedIn: () => void): boolean {
  const [renewing, setRenewing] = useState(() => !justBack && account() !== '')

  // Before the page is painted, so an app that is about to leave does not flash up first.
  useLayoutEffect(() => { if (!justBack) leaveToRenew() }, [justBack])

  useEffect(() => watchQuiet(document, window, () => {
    if (savedToken(window.localStorage, EDITION.prefix, Date.now()) !== '') { onSignedIn(); return }
    // With no copy on this device, or a change it has not kept yet, leaving could lose something.
    if (window.indexedDB !== undefined && !unkeptChange()) setRenewing(leaveToRenew())
  }), [onSignedIn])

  useEffect(() => {
    if (!renewing) return
    const stay = () => setRenewing(false)
    const timer = window.setTimeout(stay, RENEWAL_WAIT_MS)
    // Coming back with the browser's Back button shows this page as it was when it left.
    const onShow = (event: PageTransitionEvent) => { if (event.persisted) stay() }
    window.addEventListener('pageshow', onShow)
    return () => { window.clearTimeout(timer); window.removeEventListener('pageshow', onShow) }
  }, [renewing])
  return renewing
}
