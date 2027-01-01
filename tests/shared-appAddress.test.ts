// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { addressFor, APP_NAMES, placeOf, returnState, siteUrl } from '../src/shared/appAddress.ts'
import { readSignInReply } from '../src/shared/driveSignIn.ts'

describe('shared appAddress', () => {
  it('place: the site start and the app, on the main site, the test site and this Mac', () => {
    expect(placeOf('/apps/')).toEqual({ root: '/apps/', app: '' })
    expect(placeOf('/apps/index.html')).toEqual({ root: '/apps/', app: '' })
    expect(placeOf('/apps/test/')).toEqual({ root: '/apps/test/', app: '' })
    expect(placeOf('/apps/test/menu/')).toEqual({ root: '/apps/test/', app: 'menu' })
    expect(placeOf('/apps/menu/index.html')).toEqual({ root: '/apps/', app: 'menu' })
    expect(placeOf('/')).toEqual({ root: '/', app: '' })
    expect(placeOf('/trip')).toEqual({ root: '/', app: 'trip' })
    expect(siteUrl('schemas/a.json')).toBe(window.location.origin + '/schemas/a.json')
  })
  it('an address from before, a moved page and a link to another app go to the right address, the rest kept', () => {
    for (const app of Object.keys(APP_NAMES)) expect(addressFor('/apps/', '#/' + app)).toBe('/apps/' + app + '/#/' + app)
    expect(addressFor('/apps/test/', '#/menu/meal/a%20b?x=1')).toBe('/apps/test/menu/#/menu/meal/a%20b?x=1')
    expect(addressFor('/apps/', '#/budget/scenarios')).toBe('/apps/retirement/#/retirement/scenarios')
    expect(addressFor('/apps/planner/', '#/planner/agents')).toBe('/apps/builder/#/builder/agents')
    expect(addressFor('/apps/planner/', '#/menu')).toBe('/apps/menu/#/menu')
    expect(addressFor('/apps/planner/', '#/')).toBe('/apps/#/')
  })
  it('a page where it belongs stays, and the shared pages open anywhere', () => {
    for (const [path, hash] of [['/apps/', ''], ['/apps/', '#/'], ['/apps/menu/', '#/menu/pick'], ['/apps/menu/', ''], ['/apps/menu/', '#/privacy'], ['/apps/', '#/install']])
      expect(addressFor(path, hash)).toBeNull()
  })
  it('a sign-in comes back to the page it left, though Google only knows the site start', () => {
    const back = (state: string) => '#access_token=t&expires_in=3599&state=' + encodeURIComponent(state)
    for (const [path, page] of [['/apps/test/menu/', '#/menu/pick'], ['/apps/test/menu/', '#/install']]) {
      const reply = back(returnState(path, page))
      expect(addressFor('/apps/test/', reply)).toBe(path + reply)
      expect(addressFor(path, reply)).toBeNull()
      expect(readSignInReply(reply, 0)?.state).toBe(page)
    }
    expect(addressFor('/apps/', back(returnState('/apps/', '')))).toBeNull()
    // Asked for by the version before this one.
    expect(addressFor('/apps/', back('#/trip/settings'))).toBe('/apps/trip/' + back('#/trip/settings'))
    expect(addressFor('/apps/', '#error=access_denied&state=' + encodeURIComponent('trip#/trip'))).toContain('/apps/trip/#error=')
    for (const odd of ['https://evil.test', 'evil#/x', '//evil.test#/', '']) expect(addressFor('/apps/', back(odd))).toBeNull()
  })
})
