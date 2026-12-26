/** Australian tax for a resident, for the year these rates are from. Change them here, together, each July. */
export const TAX_YEAR = '2026–27'
/** When the rates here and in agePension.ts were last compared with the official pages. */
export const RATES_CHECKED = '26 December 2026'

/** Each band's start and its rate above that. */
export const BANDS: [number, number][] = [[18_200, 0.15], [45_000, 0.3], [135_000, 0.37], [190_000, 0.45]]
export const MEDICARE_RATE = 0.02
/** No Medicare levy up to this pay; above it, a share of the rest until that reaches the full levy. The 2025–26 amount, the latest published. */
export const MEDICARE_FROM = 28_011
export const MEDICARE_SHARE = 0.1
/** The low income tax offset: the most, and what it loses for each dollar above each pay. */
export const OFFSET = { most: 700, from: 37_500, share: 0.05, then: 45_000, left: 325, thenShare: 0.015 }
/** Employers need not pay super on pay above this. */
export const SUPER_PAY_LIMIT = 270_830
/** Tax taken from an employer's payment as it goes into super. */
export const SUPER_TAX = 0.15

/** The low income tax offset, which comes off the income tax. */
function lowIncomeOffset(pay: number): number {
  if (pay <= OFFSET.from) return OFFSET.most
  if (pay <= OFFSET.then) return OFFSET.most - (pay - OFFSET.from) * OFFSET.share
  return Math.max(0, OFFSET.left - (pay - OFFSET.then) * OFFSET.thenShare)
}

const inBand = (pay: number, i: number) => Math.max(0, Math.min(pay, BANDS[i + 1]?.[0] ?? Infinity) - BANDS[i][0]) * BANDS[i][1]
const medicareOn = (pay: number) => Math.min(pay * MEDICARE_RATE, Math.max(0, pay - MEDICARE_FROM) * MEDICARE_SHARE)

/** Each step of the tax on a year's pay, to show how it is worked out: the tax in each band, the offset used, and the Medicare levy. */
export function taxSteps(pay: number): { bands: number[]; offset: number; medicare: number } {
  const bands = BANDS.map((_, i) => inBand(pay, i))
  return { bands, offset: Math.min(lowIncomeOffset(pay), bands.reduce((sum, tax) => sum + tax, 0)), medicare: medicareOn(pay) }
}

/** Income tax and the Medicare levy on a year's pay. */
export function taxOn(pay: number): number {
  const income = BANDS.reduce((tax, _, i) => tax + inBand(pay, i), 0)
  const medicare = medicareOn(pay)
  return Math.max(0, income - lowIncomeOffset(pay)) + medicare
}

/** The extra tax a year on interest shared equally by people on these pays: it is taxed on top of each one's pay. */
export function taxOnInterest(pays: number[], interest: number): number {
  const share = interest / pays.length
  return pays.reduce((tax, pay) => tax + taxOn(pay + share) - taxOn(pay), 0)
}

export function takeHome(pay: number): number {
  return pay - taxOn(pay)
}

/** What reaches super in a year from an employer paying `rate` per cent on top of pay. */
export function superAdded(pay: number, rate: number): number {
  return (Math.min(pay, SUPER_PAY_LIMIT) * rate) / 100 * (1 - SUPER_TAX)
}
