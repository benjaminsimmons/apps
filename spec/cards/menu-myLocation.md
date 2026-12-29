# menu myLocation.ts

**File:** `src/menu/myLocation.ts`
**Tests:** `tests/menu-myLocation.test.ts`
**Depends on:** none

## Purpose
Asks the browser where this device is, for the "Use my location" button on Takeaways nearby, and writes the
answer as text the person can see and change in the box ("Menu planner: ask Gemini for takeaways nearby").
The browser's location service is passed in, so the tests use a made-up one.

## Interface
```ts
/** The part of the browser's location service (`navigator.geolocation`) this file uses. */
export interface GeoLike {
  getCurrentPosition(
    success: (position: { coords: { latitude: number; longitude: number } }) => void,
    failure: (error: { code: number }) => void,
    options: { enableHighAccuracy: boolean; timeout: number; maximumAge: number },
  ): void
}

export const HERE_OPTIONS = { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
export const HERE_UNAVAILABLE = 'This browser cannot tell where you are. Type your suburb or town instead.'
export const HERE_DENIED = "The browser was not allowed to share where you are. Type your suburb or town instead, or allow location for this site in the browser's settings."
export const HERE_FAILED = 'Could not find where you are just now. Type your suburb or town instead.'

/** The browser's location service, or null when it has none. */
export function browserGeo(win: { navigator: { geolocation?: GeoLike } }): GeoLike | null
/** Latitude and longitude to 4 decimal places, such as `-33.8688, 151.2093`. */
export function positionText(latitude: number, longitude: number): string
/** Whether the text is a latitude and longitude, as `positionText` writes them, rather than a place name. */
export function isPosition(text: string): boolean
/** Where this device is, as `positionText`; rejects with one of the messages above. */
export function findHere(geo: GeoLike | null): Promise<string>
```

## Rules
- **browser-geo**: `browserGeo(win)` gives `win.navigator.geolocation`, or null when it is missing. Example: `browserGeo({ navigator: {} })` is null.
- **position-text**: `positionText(-33.86882, 151.20929)` is `'-33.8688, 151.2093'`; each number is written with `toFixed(4)` and they are joined with `', '`.
- **is-position** (build review round 1: "Use my location must work with this too"): `isPosition(text)` is true when the text, ignoring spaces at either end and around the comma, is two numbers of up to 3 digits before an optional decimal part, each with an optional `-`, joined by a comma: `/^\s*-?\d{1,3}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?\s*$/`. True for `positionText(-33.86882, 151.20929)`, `' 51.5072 , -0.1276 '` and `'40, -74'`; false for `'Newtown, Sydney'`, `'12 Made Up St, Newtown'`, `'2042'` and `''`. The takeaways prompt uses it to tell Gemini the numbers are where the phone is.
- **find**: `findHere(geo)` calls `geo.getCurrentPosition` once, with `HERE_OPTIONS` as its options, and resolves to `positionText` of the position's latitude and longitude.
- **denied**: when the browser calls `failure` with code 1 (the person said no), it rejects with `new Error(HERE_DENIED)`; with any other code, `new Error(HERE_FAILED)`.
- **unavailable**: `findHere(null)` rejects with `new Error(HERE_UNAVAILABLE)` and asks nothing.

## Shape
```ts
export function findHere(geo: GeoLike | null): Promise<string> {
  if (geo === null) return Promise.reject(new Error(HERE_UNAVAILABLE))
  return new Promise((resolve, reject) => {
    geo.getCurrentPosition(
      (position) => { resolve(positionText(position.coords.latitude, position.coords.longitude)) },
      (error) => { reject(new Error(error.code === 1 ? HERE_DENIED : HERE_FAILED)) },
      HERE_OPTIONS,
    )
  })
}
```

## Out of scope
Watching the position as it changes, turning the position into a suburb name (Gemini works it out from the numbers before it searches Google), saving it.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH

/** Where this device is, as `positionText`; rejects with one of the messages above. */
=======

/** Whether the text is a latitude and longitude, as `positionText` writes them, rather than a place name. */
export function isPosition(text: string): boolean {
  return /^\s*-?\d{1,3}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?\s*$/.test(text)
}

/** Where this device is, as `positionText`; rejects with one of the messages above. */
>>>>>>> REPLACE
```
