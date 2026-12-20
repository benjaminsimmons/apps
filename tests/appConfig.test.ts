// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { GEMINI_KEY, SETTINGS_FILE, takeSignInReply } from '../src/appConfig.ts'

describe('appConfig', () => {
  beforeEach(() => { window.localStorage.clear(); window.location.hash = '' })
  it('names: the main version keeps its own key and settings file', () => {
    expect(GEMINI_KEY).toBe('apps:gemini-key')
    expect(SETTINGS_FILE).toBe('settings.json')
  })
  it('no-reply: an ordinary address is left alone', () => {
    window.location.hash = '#/trip'
    expect(takeSignInReply()).toBeNull()
    expect(window.location.hash).toBe('#/trip')
    expect(window.localStorage.length).toBe(0)
  })
})
