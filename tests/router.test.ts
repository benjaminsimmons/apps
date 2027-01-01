import { describe, expect, it } from 'vitest'
import { parseHash, routeHash, type Route, currentHash } from '../src/shared/router.ts'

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

describe('currentHash', () => {
  it('sends the address of an app that has moved to its new one, with the rest kept', () => {
    expect(currentHash('#/budget')).toBe('#/retirement')
    expect(currentHash('#/budget/scenario/a%2Fb?x=1')).toBe('#/retirement/scenario/a%2Fb?x=1')
    expect(currentHash('#/budget?x=1')).toBe('#/retirement?x=1')
  })
  it('sends the pages Planner no longer has to App Builder, with the rest kept', () => {
    expect(currentHash('#/planner/agents')).toBe('#/builder/agents')
    expect(currentHash('#/planner/review/a%2Fb?doc=build%20review')).toBe('#/builder/review/a%2Fb?doc=build%20review')
    expect(currentHash('#/planner/waiting')).toBe('#/builder/waiting')
    for (const hash of ['#/planner/reviews', '#/planner/list/agents']) expect(currentHash(hash)).toBe(hash)
  })
  it('sends the old sprint pages to the Sprints page, on the tab that took their place', () => {
    expect(currentHash('#/planner/sprint-review/p1')).toBe('#/builder/sprints/p1?tab=review')
    expect(currentHash('#/builder/sprint-pick/p1?task=a')).toBe('#/builder/sprints/p1?tab=choose&task=a')
    expect(currentHash('#/builder/sprint-pick')).toBe('#/builder/sprints?tab=choose')
    expect(currentHash('#/builder/focus?task=a')).toBe('#/builder/sprints?task=a')
    for (const hash of ['#/planner/focus', '#/builder/sprints/p1', '#/builder/focused']) expect(currentHash(hash)).toBe(hash)
  })
  it('leaves every other address alone', () => {
    for (const hash of ['', '#/', '#/retirement/guide', '#/planner/list/budget', '#/budgeting', '#/toString']) expect(currentHash(hash)).toBe(hash)
  })
})
