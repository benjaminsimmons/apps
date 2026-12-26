import type { Band } from './plan.ts'

const DOLLARS = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 })

export function dollars(amount: number): string {
  return DOLLARS.format(Math.round(amount)).replace('-$0', '$0')
}

const count = (n: number, one: string) => n + ' ' + one + (n === 1 ? '' : 's')

/** `2 years 3 months`, `1 year` or `5 months`. */
export function span(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years > 0 ? count(years, 'year') : '', rest > 0 ? count(rest, 'month') : ''].filter((s) => s !== '').join(' ')
}

/** How a band compares with the target age, for example `2 years 3 months earlier`. */
export function compared(band: Band): string {
  if (band.late === null) return 'Never enough to retire'
  if (band.late === 0) return 'On target'
  return span(Math.abs(band.late)) + (band.late < 0 ? ' earlier' : ' later')
}

/** The age a band would retire at: `57` or `57 and 9 months`. */
export function bandAge(band: Band, retireAge: number): string {
  if (band.late === null) return '–'
  const months = retireAge * 12 + band.late
  const rest = months % 12
  return Math.floor(months / 12) + (rest === 0 ? '' : ' and ' + count(rest, 'month'))
}
