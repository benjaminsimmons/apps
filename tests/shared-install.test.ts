// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { INSTALL_APPS, installName, manifestFor, setInstallLinks } from '../src/shared/install.ts'

const href = (sel: string) => document.head.querySelector(sel)?.getAttribute('href')

describe('shared install', () => {
  beforeEach(() => { document.head.innerHTML = '' })
  it('apps', () => {
    expect(INSTALL_APPS).toEqual({ planner: 'Planner', builder: 'App Builder', trip: 'Trip planner', menu: 'Menu planner', exercise: 'Exercise planner', retirement: 'Retirement planner' })
  })
  it('manifest', () => {
    expect(manifestFor('menu')).toBe('manifest-menu.webmanifest')
    expect(manifestFor('exercise')).toBe('manifest-exercise.webmanifest')
    for (const page of ['', 'privacy', 'changes', 'install', 'toString']) expect(manifestFor(page)).toBe('manifest.webmanifest')
  })
  it('name', () => {
    expect(installName('menu', false)).toBe('Menu planner')
    expect(installName('', false)).toBe('Apps')
    expect(installName('menu', true)).toBe('Menu planner (test)')
    expect(installName('privacy', true)).toBe('Apps (test)')
  })
  it('links', () => {
    document.head.innerHTML = '<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./apple-touch-icon.png">'
    setInstallLinks(document, 'trip', false)
    expect(href('link[rel="manifest"]')).toBe('./manifest-trip.webmanifest')
    expect(href('link[rel="apple-touch-icon"]')).toBe('./icons/trip-180.png')
    expect(document.head.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('Trip planner')
    setInstallLinks(document, '', true)
    expect(href('link[rel="manifest"]')).toBe('./manifest.webmanifest')
    expect(href('link[rel="apple-touch-icon"]')).toBe('./apple-touch-icon.png')
    expect(document.head.querySelector('meta[name="apple-mobile-web-app-title"]')?.getAttribute('content')).toBe('Apps (test)')
    expect(document.head.querySelectorAll('link, meta')).toHaveLength(3)
  })
  it('links-missing', () => {
    setInstallLinks(document, 'menu', false)
    setInstallLinks(document, 'menu', false)
    expect(document.head.querySelectorAll('link[rel="manifest"]')).toHaveLength(1)
    expect(href('link[rel="manifest"]')).toBe('./manifest-menu.webmanifest')
  })
})
