/** What of Retirement planner can be ticked to share: each scenario, and the defaults for new plans. */
import { live } from '../shared/records.ts'
import type { Shareable } from '../shared/shareParts.ts'
import type { RateDefaults, RetirementData, Scenario } from './types.ts'

const DEFAULTS = 'defaults'

export const SHARE_SCENARIOS: Shareable<RetirementData> = {
  items: (data) => live(data.scenarios).map((s) => ({ key: s.id, label: s.name })),
  extras: [{ key: DEFAULTS, label: 'Your defaults for new plans' }],
  keysOf: (collection, record) => [collection === 'defaults' ? DEFAULTS : record.id],
  toRecords: (d) => ({ scenarios: d.scenarios, defaults: d.defaults }),
  withRecords: (d, r) => ({ ...d, scenarios: r.scenarios as Scenario[], defaults: r.defaults as RateDefaults[] }),
}
