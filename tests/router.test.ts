import { describe, expect, it } from 'vitest'
import { parseHash, routeHash, type Route } from '../src/shared/router.ts'

describe('router', () => {
  it('home', () => {
    for (const h of ['', '#', '#/']) expect(parseHash(h)).toEqual({ app: '', view: '', id: null, params: {} })
  })
  it('app-only', () => {
    expect(parseHash('#/planner')).toEqual({ app: 'planner', view: '', id: null, params: {} })
  })
  it('view', () => {
    expect(parseHash('#/planner/my-day')).toEqual({ app: 'planner', view: 'my-day', id: null, params: {} })
  })
  it('id', () => {
    expect(parseHash('#/planner/list/abc%20d')).toEqual({ app: 'planner', view: 'list', id: 'abc d', params: {} })
  })
  it('params', () => {
    expect(parseHash('#/planner/my-day?q=milk&x=1').params).toEqual({ q: 'milk', x: '1' })
  })
  it('build', () => {
    expect(routeHash({ app: 'planner', view: 'list', id: 'abc d' })).toBe('#/planner/list/abc%20d')
    expect(routeHash({ app: 'planner' })).toBe('#/planner')
    expect(routeHash({ app: '' })).toBe('#/')
    expect(routeHash({ app: 'planner', view: 'my-day', params: { q: 'a b' } })).toBe('#/planner/my-day?q=a+b')
    expect(routeHash({ app: 'planner', view: 'my-day', id: '', params: {} })).toBe('#/planner/my-day')
  })
  it('round-trip', () => {
    const routes: Route[] = [
      { app: 'planner', view: 'list', id: 'x-1', params: { a: '1' } },
      { app: 'planner', view: '', id: null, params: {} },
      { app: '', view: '', id: null, params: {} },
    ]
    for (const r of routes) expect(parseHash(routeHash(r))).toEqual(r)
  })
})
