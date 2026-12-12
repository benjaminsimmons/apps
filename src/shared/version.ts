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
