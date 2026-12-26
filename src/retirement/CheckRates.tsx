import type { JSX } from 'react'
import { COUPLE, DEEMED_HIGH, DEEMED_LOW, PENSION_AGE, PENSION_RATES_FROM, SINGLE } from './agePension.ts'
import { SUPER_AGE, SUPER_AGE_WORKING } from './household.ts'
import { BANDS, MEDICARE_FROM, MEDICARE_RATE, MEDICARE_SHARE, OFFSET, SUPER_PAY_LIMIT, SUPER_TAX, TAX_YEAR } from './tax.ts'
import { cents, dollars, share } from './format.ts'
import { CheckTable } from './CheckTable.tsx'

const SOURCES: [string, string][] = [
  ['Income tax rates (Australian Taxation Office)', 'https://www.ato.gov.au/tax-rates-and-codes/tax-rates-australian-residents'],
  ['Low income tax offset (Australian Taxation Office)', 'https://www.ato.gov.au/individuals-and-families/income-deductions-offsets-and-records/tax-offsets/low-income-tax-offset'],
  ['Medicare levy for low incomes (Australian Taxation Office)', 'https://www.ato.gov.au/individuals-and-families/medicare-and-private-health-insurance/medicare-levy/medicare-levy-reduction/medicare-levy-reduction-for-low-income-earners'],
  ['Employer super limit (Australian Taxation Office)', 'https://www.ato.gov.au/tax-rates-and-codes/key-superannuation-rates-and-thresholds/super-guarantee'],
  ['Age Pension assets test (Services Australia)', 'https://www.servicesaustralia.gov.au/assets-test-for-age-pension'],
  ['Age Pension income test (Services Australia)', 'https://www.servicesaustralia.gov.au/income-test-for-age-pension'],
  ['Super and the Age Pension (Services Australia)', 'https://www.servicesaustralia.gov.au/superannuation?context=22526'],
]

/** Every rate the sums use, read from the same place they read it. */
export function CheckRates(): JSX.Element {
  const pension = (name: string, of: (r: typeof SINGLE) => string) => [name, of(SINGLE), of(COUPLE)]
  return (
    <>
      <h2>{'Tax rates, ' + TAX_YEAR}</h2>
      <CheckTable name="Income tax" head={['Pay a year', 'Tax on each dollar']} rows={[
        ['Up to ' + dollars(BANDS[0][0]), 'None'],
        ...BANDS.map(([from, rate], i) => [i === BANDS.length - 1 ? 'Above ' + dollars(from) : dollars(from + 1) + ' to ' + dollars(BANDS[i + 1][0]), share(rate)]),
      ]} />
      <ul>
        <li>{'Low income tax offset: ' + dollars(OFFSET.most) + ' off the income tax, less ' + share(OFFSET.share) + ' of pay above ' + dollars(OFFSET.from) + '. At ' + dollars(OFFSET.then) + ' it is ' + dollars(OFFSET.left) + ', then loses ' + share(OFFSET.thenShare) + ' of the rest. It never goes below 0.'}</li>
        <li>{'Medicare levy: ' + share(MEDICARE_RATE) + ' of pay, or ' + share(MEDICARE_SHARE) + ' of pay above ' + dollars(MEDICARE_FROM) + ' if that is less. That limit is for 2025–26, the latest published.'}</li>
        <li>Not counted: the 15% rate falls to 14% from July 2027, which would leave you slightly better off.</li>
      </ul>
      <h2>Super rules</h2>
      <ul>
        <li>{'Employers pay the rate in your plan on pay up to ' + dollars(SUPER_PAY_LIMIT) + ' a year, and ' + share(SUPER_TAX) + ' tax comes off it on the way in.'}</li>
        <li>{'Super can be used from ' + SUPER_AGE + ' once you stop work, and from ' + SUPER_AGE_WORKING + ' even if you have not.'}</li>
      </ul>
      <h2>{'Age Pension rates from ' + PENSION_RATES_FROM}</h2>
      <CheckTable name="Age Pension" head={['Each fortnight', 'Single', 'Couple']} rows={[
        pension('Full pension, each person', (r) => cents(r.most)),
        pension('Assets with no effect, homeowner', (r) => dollars(r.assets.homeowner)),
        pension('Assets with no effect, not a homeowner', (r) => dollars(r.assets['non-homeowner'])),
        pension('Taken off each person for every $1,000 above that', (r) => cents(r.perThousand)),
        pension('Income with no effect', (r) => dollars(r.income)),
        pension('Taken off each person for every $1 above that', (r) => cents(r.perDollar)),
        pension('Savings and super taken to earn ' + share(DEEMED_LOW) + ' a year', (r) => 'Up to ' + dollars(r.deemedLow)),
      ]} />
      <p>{'Savings and super above that are taken to earn ' + share(DEEMED_HIGH) + ' a year. The pension starts at ' + PENSION_AGE + '.'}</p>
      <h2>Where the rates come from</h2>
      <ul>{SOURCES.map(([name, href]) => <li key={href}><a href={href} rel="noreferrer">{name}</a></li>)}</ul>
    </>
  )
}
