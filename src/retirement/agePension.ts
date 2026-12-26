/**
 * The Age Pension, from Services Australia's rates, assets test, income test and deeming pages.
 * The amounts change each March, July and September: change them here together, with the date.
 */
export const PENSION_RATES_FROM = '20 September 2026'
export const PENSION_AGE = 67
export const FORTNIGHTS = 26

/** Whether the plan counts the Age Pension, and whether the household owns its home, which lowers the assets limit. */
export type PensionChoice = 'none' | 'homeowner' | 'non-homeowner'
export const PENSION_CHOICES: PensionChoice[] = ['homeowner', 'non-homeowner', 'none']

interface Rules {
  /** The most each person gets a fortnight, with supplements. */
  most: number
  /** Assets with no effect, for the household. */
  assets: { homeowner: number; 'non-homeowner': number }
  /** Taken off each person's fortnight for every $1,000 of assets above that. */
  perThousand: number
  /** The household's income a fortnight with no effect, and what each dollar above it takes off each person's. */
  income: number
  perDollar: number
  /** Savings and super up to this are taken to earn the lower rate, and the rest the higher. */
  deemedLow: number
}
export const SINGLE: Rules = { most: 1_237.7, assets: { homeowner: 333_000, 'non-homeowner': 600_000 }, perThousand: 3, income: 226, perDollar: 0.5, deemedLow: 66_800 }
export const COUPLE: Rules = { most: 933, assets: { homeowner: 499_000, 'non-homeowner': 766_000 }, perThousand: 1.5, income: 396, perDollar: 0.25, deemedLow: 110_600 }
export const DEEMED_LOW = 0.0175
export const DEEMED_HIGH = 0.0375

export interface Household {
  couple: boolean
  /** How many of them have reached the pension age. */
  eligible: number
  /** Savings, and the super of anyone who has reached the pension age. */
  assets: number
  /** What they earn from work a year, before tax. */
  pay: number
}

/** What the household gets a year: the lower of what the assets test and the income test allow. */
export function agePension(choice: PensionChoice, { couple, eligible, assets, pay }: Household): number {
  if (choice === 'none' || eligible === 0) return 0
  const rules = couple ? COUPLE : SINGLE
  const byAssets = (Math.max(0, assets - rules.assets[choice]) / 1_000) * rules.perThousand
  const deemed = Math.min(assets, rules.deemedLow) * DEEMED_LOW + Math.max(0, assets - rules.deemedLow) * DEEMED_HIGH
  const byIncome = Math.max(0, (pay + deemed) / FORTNIGHTS - rules.income) * rules.perDollar
  return Math.max(0, rules.most - Math.max(byAssets, byIncome)) * eligible * FORTNIGHTS
}
