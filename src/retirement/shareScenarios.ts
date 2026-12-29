/** What of Retirement planner can be ticked to share: each scenario, and the defaults for new plans. */
import { live } from '../shared/records.ts'
import { canRead, type Sends, type Shareable } from '../shared/shareParts.ts'
import { exportJson, parseJson } from './transfer.ts'
import type { RateDefaults, RetirementData, Scenario } from './types.ts'

const DEFAULTS = 'defaults'

export const SHARE_SCENARIOS: Shareable<RetirementData> = {
  items: (data) => live(data.scenarios).map((s) => ({ key: s.id, label: s.name })),
  extras: [{ key: DEFAULTS, label: 'Your defaults for new plans' }],
  keysOf: (collection, record) => [collection === 'defaults' ? DEFAULTS : record.id],
  sends: {
    scenarios: { name: true, inputs: true } satisfies Sends<Scenario>,
    defaults: { savingsRate: true, superGrowth: true, inflation: true } satisfies Sends<RateDefaults>,
  },
  words: {
    scenarios: { one: 'scenario', fields: {
      name: 'Name', 'inputs.age': 'Age', 'inputs.retireAge': 'Retirement age', 'inputs.superSavings': 'Super now', 'inputs.savings': 'Other savings', 'inputs.stages': 'Spending',
      'inputs.stretch': 'Extras', 'inputs.stretchToAge': 'Extras end at age', 'inputs.workSpending': 'Spending until retirement', 'inputs.lastAge': 'Money lasts to age',
      'inputs.superRate': 'Super paid by the employer', 'inputs.incomes': 'Pay', 'inputs.partner': 'Partner', 'inputs.agePension': 'Age Pension', 'inputs.house': 'House',
    } },
    defaults: { one: 'defaults for new plans', fields: {} },
  },
  merging: { whole: ['inputs.house'] },
  readable: canRead(parseJson, exportJson),
  toRecords: (d) => ({ scenarios: d.scenarios, defaults: d.defaults }),
  withRecords: (d, r) => ({ ...d, scenarios: r.scenarios as Scenario[], defaults: r.defaults as RateDefaults[] }),
}
