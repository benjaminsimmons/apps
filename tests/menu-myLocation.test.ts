import { describe, expect, it } from 'vitest'
import {
  HERE_DENIED, HERE_FAILED, HERE_OPTIONS, HERE_UNAVAILABLE, browserGeo, findHere, isPosition, positionText, type GeoLike,
} from '../src/menu/myLocation.ts'

function fakeGeo(answer: 'ok' | number): { geo: GeoLike; calls: unknown[] } {
  const calls: unknown[] = []
  const geo: GeoLike = {
    getCurrentPosition(success, failure, options) {
      calls.push(options)
      if (answer === 'ok') success({ coords: { latitude: -33.86882, longitude: 151.20929 } })
      else failure({ code: answer })
    },
  }
  return { geo, calls }
}

describe('myLocation', () => {
  it('browser-geo', () => {
    expect(browserGeo({ navigator: {} })).toBeNull()
    const { geo } = fakeGeo('ok')
    expect(browserGeo({ navigator: { geolocation: geo } })).toBe(geo)
  })
  it('position-text', () => {
    expect(positionText(-33.86882, 151.20929)).toBe('-33.8688, 151.2093')
    expect(positionText(0, 0)).toBe('0.0000, 0.0000')
  })
  it('is-position', () => {
    expect(isPosition(positionText(-33.86882, 151.20929))).toBe(true)
    expect(isPosition(' 51.5072 , -0.1276 ')).toBe(true)
    expect(isPosition('40, -74')).toBe(true)
    expect(isPosition('Newtown, Sydney')).toBe(false)
    expect(isPosition('12 Made Up St, Newtown')).toBe(false)
    expect(isPosition('2042')).toBe(false)
    expect(isPosition('')).toBe(false)
  })
  it('find', async () => {
    const { geo, calls } = fakeGeo('ok')
    await expect(findHere(geo)).resolves.toBe('-33.8688, 151.2093')
    expect(calls).toEqual([{ enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }])
    expect(calls[0]).toEqual(HERE_OPTIONS)
  })
  it('denied', async () => {
    await expect(findHere(fakeGeo(1).geo)).rejects.toThrow(HERE_DENIED)
    await expect(findHere(fakeGeo(2).geo)).rejects.toThrow(HERE_FAILED)
    await expect(findHere(fakeGeo(3).geo)).rejects.toThrow(HERE_FAILED)
  })
  it('unavailable', async () => {
    await expect(findHere(null)).rejects.toThrow(HERE_UNAVAILABLE)
  })
})
