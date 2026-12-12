# shared version.ts

**File:** `src/shared/version.ts`
**Tests:** `tests/shared-version.test.ts`
**Depends on:** nothing

## Purpose
The line at the foot of every page that says which version of the apps is running and when it was deployed,
so a user can tell whether a change has reached the site (#265 (Show the version number and deploy date in the
apps)). The build fills in `VITE_APP_VERSION` (the number of commits on the branch and the short commit id,
such as `412 (abc1234)`) and `VITE_BUILT_AT` (when the site was built, as an ISO time); see `vite.config.ts`.

## Interface
```ts
/** For example `Version 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm`, in the viewer's own time zone. */
export function versionText(version: string, builtAt: string): string
/** `versionText` with the values the build filled in. */
export function appVersion(): string
```

## Rules
- **text**: `versionText(version, builtAt)` gives `Version ` + `version`, then, when `builtAt` is a valid time, `, deployed ` + its weekday (`Sun` to `Sat`), day of the month, month (`Jan` to `Dec`) and year, ` at `, then the hour on a 12-hour clock (12 for noon and midnight), `:`, the minutes as two digits, and ` am` or ` pm`, all in local time.
- **no-time**: when `builtAt` is `''` or not a valid time, it gives only `Version ` + `version`.
- **local**: when `version` is `''` (tests, and a copy built outside git, where nothing is filled in) it gives `Version: this computer's own copy`, whatever `builtAt` is.
- **env**: `appVersion()` reads `import.meta.env.VITE_APP_VERSION` and `import.meta.env.VITE_BUILT_AT`, each used only when it is a string (otherwise `''`), and gives `versionText` of them.

## Shape
The whole file, exactly:
```ts
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** For example `Version 412 (abc1234), deployed Sat 12 Dec 2026 at 8:40 pm`, in the viewer's own time zone. */
export function versionText(version: string, builtAt: string): string {
  if (version === '') return "Version: this computer's own copy"
  const when = new Date(builtAt)
  if (builtAt === '' || Number.isNaN(when.getTime())) return 'Version ' + version
  const hour = when.getHours() % 12 === 0 ? 12 : when.getHours() % 12
  const minutes = String(when.getMinutes()).padStart(2, '0')
  const half = when.getHours() < 12 ? 'am' : 'pm'
  const day = DAYS[when.getDay()] + ' ' + when.getDate() + ' ' + MONTHS[when.getMonth()] + ' ' + when.getFullYear()
  return 'Version ' + version + ', deployed ' + day + ' at ' + hour + ':' + minutes + ' ' + half
}

/** `versionText` with the values the build filled in. */
export function appVersion(): string {
  const version: unknown = import.meta.env.VITE_APP_VERSION
  const builtAt: unknown = import.meta.env.VITE_BUILT_AT
  return versionText(typeof version === 'string' ? version : '', typeof builtAt === 'string' ? builtAt : '')
}
```

## Out of scope
Where the line is shown (the App does that) and how the build works out the values (`vite.config.ts`).
