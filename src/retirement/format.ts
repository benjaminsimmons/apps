import type { Band } from './plan.ts'
import type { House, PlanInputs, Stage } from './types.ts'

const DOLLARS = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', maximumFractionDigits: 0 })

export function dollars(amount: number): string {
  return DOLLARS.format(Math.round(amount)).replace('-$0', '$0')
}

const CENTS = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' })

export function cents(amount: number): string {
  return CENTS.format(amount)
}

/** A share as a percentage, for example `3.75%`. */
export function share(part: number): string {
  return (part * 100).toLocaleString('en-AU', { maximumFractionDigits: 2 }).replace(/^-0$/, '0') + '%'
}

/** `$100,000 a year`, or `$100,000 a year until 65, then $80,000`. */
export function spendingText(stages: Stage[]): string {
  return stages.map((s, i) => (i === 0 ? '' : ', then ') + dollars(s.spending) + (i === 0 ? ' a year' : '') + (s.toAge === null ? '' : ' until ' + s.toAge)).join('')
}

/** `extras of $20,000 a year until 75`, or without the age when they go on to the end. */
export function extrasText(inputs: PlanInputs): string {
  return 'extras of ' + dollars(inputs.stretch) + ' a year' + (inputs.stretchToAge === null ? '' : ' until ' + inputs.stretchToAge)
}

/** What the home brings, for example `$300,000 from selling your house at 65`. */
export function houseText(house: House): string {
  const amount = dollars(house.amount)
  if (house.kind === 'sell') return amount + ' from selling your house at ' + house.age
  if (house.kind === 'borrow-once') return amount + ' borrowed against your house at ' + house.age
  return amount + ' a year borrowed against your house from ' + house.age + (house.toAge === null ? '' : ' until ' + house.toAge)
}

/** The ages at which something happens with the home, for the timeline. */
export function houseEvents(house: House | null): [number, string][] {
  if (house === null) return []
  const amount = dollars(house.amount)
  if (house.kind === 'sell') return [[house.age, 'You sell your house and keep ' + amount]]
  if (house.kind === 'borrow-once') return [[house.age, 'You borrow ' + amount + ' against your house']]
  const start: [number, string] = [house.age, 'You start borrowing ' + amount + ' a year against your house']
  return house.toAge === null ? [start] : [start, [house.toAge, 'You stop borrowing against your house']]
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

/** An age in months as `57` or `57 and 9 months`. */
export function ageText(months: number): string {
  const rest = months % 12
  return Math.floor(months / 12) + (rest === 0 ? '' : ' and ' + count(rest, 'month'))
}

/** The age a band would retire at: `57` or `57 and 9 months`. */
export function bandAge(band: Band, retireAge: number): string {
  if (band.late === null) return '–'
  return ageText(retireAge * 12 + band.late)
}
