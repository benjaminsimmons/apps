/** Australian tax for a resident, for the year these rates are from. Change them here, together, each July. */
export const TAX_YEAR = '2026–27'

/** Each band's start and its rate above that. */
const BANDS: [number, number][] = [[18_200, 0.15], [45_000, 0.3], [135_000, 0.37], [190_000, 0.45]]
const MEDICARE_RATE = 0.02
/** No Medicare levy up to this pay; above it, a tenth of the rest until that reaches the full levy. */
const MEDICARE_FROM = 28_011
/** Employers need not pay super on pay above this. */
export const SUPER_PAY_LIMIT = 270_830
/** Tax taken from an employer's payment as it goes into super. */
const SUPER_TAX = 0.15

/** The low income tax offset, which comes off the income tax. */
function lowIncomeOffset(pay: number): number {
  if (pay <= 37_500) return 700
  if (pay <= 45_000) return 700 - (pay - 37_500) * 0.05
  return Math.max(0, 325 - (pay - 45_000) * 0.015)
}

/** Income tax and the Medicare levy on a year's pay. */
export function taxOn(pay: number): number {
  const income = BANDS.reduce((tax, [from, rate], i) => tax + Math.max(0, Math.min(pay, BANDS[i + 1]?.[0] ?? Infinity) - from) * rate, 0)
  const medicare = Math.min(pay * MEDICARE_RATE, Math.max(0, pay - MEDICARE_FROM) * 0.1)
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
