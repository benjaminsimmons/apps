import type { RetirementData, PlanInputs, Rates, Scenario } from './types.ts'
import { RetirementError } from './types.ts'
import { byName, live, touch } from '../shared/records.ts'
import { START_RATES } from './form.ts'
import { parseJson, restoreData } from './transfer.ts'

export const NAME_NEEDED = 'Give the scenario a name first.'
export const GONE = 'That scenario is no longer here.'

export function liveScenarios(data: RetirementData): Scenario[] {
  return live(data.scenarios).sort(byName)
}

function named(name: string): string {
  const clean = name.trim()
  if (clean === '') throw new RetirementError(NAME_NEEDED)
  return clean
}

export function addScenario(data: RetirementData, id: string, name: string, inputs: PlanInputs, now: Date): RetirementData {
  return { ...data, scenarios: [...data.scenarios, touch({ id, updatedAt: '', name: named(name), inputs }, now)] }
}

function change(data: RetirementData, id: string, make: (s: Scenario) => Scenario, now: Date): RetirementData {
  if (!live(data.scenarios).some((s) => s.id === id)) throw new RetirementError(GONE)
  return { ...data, scenarios: data.scenarios.map((s) => (s.id === id ? touch(make(s), now) : s)) }
}

/** What a new plan starts with: the person's own rates once they have set them. */
export function startRates(data: RetirementData): Rates {
  const { savingsRate, superGrowth, inflation } = live(data.defaults)[0] ?? START_RATES
  return { savingsRate, superGrowth, inflation }
}

export type Change = (data: RetirementData, now: Date) => RetirementData

/** Every change the screens can make. Each gives false, or null, when it was refused; the app then shows why. */
export function retirementActions(run: (change: Change, replaceUnreadable?: boolean) => boolean, newId: () => string) {
  return {
    /** The new scenario's id. */
    add(name: string, inputs: PlanInputs): string | null {
      const id = newId()
      return run((data, now) => addScenario(data, id, name, inputs, now)) ? id : null
    },
    save: (id: string, name: string, inputs: PlanInputs) => run((data, now) => change(data, id, (s) => ({ ...s, name: named(name), inputs }), now)),
    remove: (id: string) => run((data, now) => change(data, id, (s) => ({ ...s, deleted: true }), now)),
    /** Changes what new plans start with. There is one record, so two devices never keep one each. */
    setRates: (rates: Rates) => run((data, now) => ({ ...data, defaults: [touch({ id: 'defaults', updatedAt: '', ...rates }, now)] })),
    /** How many scenarios the backup brought back. */
    restore(text: string): number | null {
      let count = 0
      const ok = run((data, now) => {
        const backup = parseJson(text)
        count = live(backup.scenarios).length
        return restoreData(data, backup, now)
      }, true)
      return ok ? count : null
    },
  }
}

export type RetirementActions = ReturnType<typeof retirementActions>
