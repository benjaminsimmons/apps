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
