# shared version.ts

**File:** `src/shared/version.ts`
**Tests:** `tests/shared-version.test.ts`
**Depends on:** none

## Purpose
The line at the foot of every page that says which versions are running and when the site was deployed, so a user
can tell whether a change has reached the site (#265 (Show the version number and deploy date in the apps)), for
example `Menu planner 1.1.0 · Platform 1.5.0 · build 525 (2ecaa48), deployed Sun 13 Dec 2026 at 9:01 am`. The
versions come from the change log (#278 (Apps: proper version numbers, major.minor per app and for the shared
platform)); the build fills in `VITE_APP_VERSION` (the build number: the number of commits on the branch and the
short commit id) and `VITE_BUILT_AT` (when the site was built, as an ISO time); see `vite.config.ts`.

## Interface
```ts
/** For example `Sat 12 Dec 2026 at 8:40 pm`, in the viewer's own time zone; `''` when `time` is not a valid time. */
export function whenText(time: string): string
/** `parts` are the versions to show, for example `['Menu planner 1.1.0', 'Platform 1.5.0']`. */
export function versionText(parts: string[], build: string, builtAt: string): string
/** `versionText` with the build values the build filled in. */
export function appVersion(parts: string[]): string
```

## Rules
- **when**: `whenText` gives the weekday (`Sun` to `Sat`), day of the month, month (`Jan` to `Dec`) and year, ` at `, then the hour on a 12-hour clock (12 for noon and midnight), `:`, the minutes as two digits, and ` am` or ` pm`, all in local time; `''` for `''` or a time that is not valid.
- **text**: `versionText` joins `parts` with ` · `, then adds ` · build ` + `build`, then, when `whenText(builtAt)` is not `''`, `, deployed ` + it. With no parts it starts at `build `.
- **local**: when `build` is `''` (tests, and a copy built outside git) the end is `this computer's own copy` in place of the build and deploy time, for example `Platform 1.5.0 · this computer's own copy`.
- **env**: `appVersion(parts)` reads `import.meta.env.VITE_APP_VERSION` and `import.meta.env.VITE_BUILT_AT`, each used only when it is a string (otherwise `''`), and gives `versionText(parts, …)`.

## Shape
The whole file, exactly:
```ts
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** For example `Sat 12 Dec 2026 at 8:40 pm`, in the viewer's own time zone; `''` when `time` is not a valid time. */
export function whenText(time: string): string {
  const when = new Date(time)
  if (time === '' || Number.isNaN(when.getTime())) return ''
  const hour = when.getHours() % 12 === 0 ? 12 : when.getHours() % 12
  const minutes = String(when.getMinutes()).padStart(2, '0')
  const half = when.getHours() < 12 ? 'am' : 'pm'
  const day = DAYS[when.getDay()] + ' ' + when.getDate() + ' ' + MONTHS[when.getMonth()] + ' ' + when.getFullYear()
  return day + ' at ' + hour + ':' + minutes + ' ' + half
}

/** `parts` are the versions to show, for example `['Menu planner 1.1.0', 'Platform 1.5.0']`. */
export function versionText(parts: string[], build: string, builtAt: string): string {
  const start = parts.length > 0 ? parts.join(' · ') + ' · ' : ''
  if (build === '') return start + "this computer's own copy"
  const when = whenText(builtAt)
  return start + 'build ' + build + (when === '' ? '' : ', deployed ' + when)
}

/** `versionText` with the build values the build filled in. */
export function appVersion(parts: string[]): string {
  const build: unknown = import.meta.env.VITE_APP_VERSION
  const builtAt: unknown = import.meta.env.VITE_BUILT_AT
  return versionText(parts, typeof build === 'string' ? build : '', typeof builtAt === 'string' ? builtAt : '')
}
```

## Out of scope
Where the line is shown and which versions it names (the App does that), and how the build works out the values (`vite.config.ts`).
