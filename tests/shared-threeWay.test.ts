import { describe, expect, it } from 'vitest'
import { incoming, takeIn } from '../src/shared/shareIncoming.ts'
import { sentRecords } from '../src/shared/shareSent.ts'
import { newTerms } from '../src/shared/shareTerms.ts'
import { changeText } from '../src/shared/shareText.ts'
import { threeWay } from '../src/shared/threeWay.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { emptyMenu, type MenuData } from '../src/menu/types.ts'
import { SHARE_SCENARIOS } from '../src/retirement/shareScenarios.ts'
import { emptyRetirement, type PlanInputs, type RetirementData } from '../src/retirement/types.ts'

const START: PlanInputs = {
  age: 40, retireAge: 60, superSavings: 100000, savings: 20000, stages: [{ spending: 60000, toAge: null }], stretch: 0, stretchToAge: null, workSpending: null, lastAge: 95, superRate: 12,
  incomes: [], partner: null, agePension: 'none', house: null, savingsRate: 4.5, superGrowth: 6, inflation: 2.5,
}
const at = (day: number) => `2027-01-0${day}T00:00:00.000Z`

describe('threeWay', () => {
  it('fields: what only one changed is kept from each, and theirs where both did', () => {
    expect(threeWay({ a: 2, b: 1, inputs: { x: 5, y: 1 } }, { a: 1, b: 1, c: 1, inputs: { x: 1, y: 1 } }, { a: 3, b: 4, c: 1, inputs: { x: 6, y: 7 } }))
      .toEqual({ merged: { a: 2, b: 4, inputs: { x: 5, y: 7 } }, clashes: ['a', 'inputs.x'] })
  })
  it('lists: both people\'s additions, removals and changes inside one thing', () => {
    const step = (id: string, title = id, done = false) => ({ id, title, done })
    expect(threeWay({ steps: [step('a', 'A2'), step('c'), step('t')] }, { steps: [step('a'), step('b'), step('c')] }, { steps: [step('a', 'a', true), step('b'), step('m')] }).merged)
      .toEqual({ steps: [step('a', 'A2', true), step('t'), step('m')] })
    expect(threeWay({ ids: ['x', 't'] }, { ids: ['x', 'y'] }, { ids: ['x', 'y', 'm'] }).merged).toEqual({ ids: ['x', 't', 'm'] })
  })
  it('whole: a list too long, one with nothing to tell its things apart, or a field kept whole, is theirs', () => {
    expect(threeWay({ ids: ['a', 't'] }, { ids: ['a'] }, { ids: ['a', 'm'] }, { atMost: { ids: 2 } })).toEqual({ merged: { ids: ['a', 't'] }, clashes: ['ids'] })
    expect(threeWay({ n: [{ pay: 2 }] }, { n: [{ pay: 1 }] }, { n: [{ pay: 3 }] })).toEqual({ merged: { n: [{ pay: 2 }] }, clashes: ['n'] })
    expect(threeWay({ h: { k: 2, z: 1 } }, { h: { k: 1, z: 1 } }, { h: { k: 1, z: 3 } }, { whole: ['h'] }).merged).toEqual({ h: { k: 2, z: 1 } })
  })
})

describe('accepting after my own change', () => {
  const plans = (inputs: Partial<PlanInputs>, day: number): RetirementData => ({ ...emptyRetirement(), scenarios: [{ id: 's', name: 'Basic', updatedAt: at(day), inputs: { ...START, ...inputs } }] })
  const terms = newTerms({ all: false, keys: ['s'] }, true)
  const last = sentRecords(SHARE_SCENARIOS, plans({}, 1), terms, null, null)
  const coming = (mine: RetirementData, theirs: RetirementData) => incoming(SHARE_SCENARIOS, mine, SHARE_SCENARIOS.toRecords(theirs), terms.choice, { last, decide: true })

  it('scenario: my retirement age stays when I accept their savings', () => {
    const mine = plans({ retireAge: START.retireAge + 1 }, 5)
    const list = coming(mine, plans({ savings: START.savings + 5000 }, 3))
    expect(takeIn(SHARE_SCENARIOS, mine, list).scenarios[0].inputs).toMatchObject({ retireAge: START.retireAge + 1, savings: START.savings + 5000 })
    expect(changeText(SHARE_SCENARIOS, { id: 'c', key: 's', newItem: false, parts: list }, []).lines).toHaveLength(1)
  })
  it('scenario: says when we both changed the same number, and never makes a plan the app could not read', () => {
    const both = coming(plans({ retireAge: START.retireAge + 1 }, 5), plans({ retireAge: START.retireAge + 2 }, 3))
    expect(changeText(SHARE_SCENARIOS, { id: 'c', key: 's', newItem: false, parts: both }, []).lines[0]).toContain('(you changed this too)')
    // Older now, and retiring earlier, are each fine but not together.
    const mine = plans({ age: START.retireAge - 1 }, 5)
    const theirs = plans({ retireAge: START.age + 1 }, 3)
    expect([mine, theirs].map(SHARE_SCENARIOS.readable)).toEqual([true, true])
    expect(SHARE_SCENARIOS.readable(takeIn(SHARE_SCENARIOS, mine, coming(mine, theirs)))).toBe(true)
  })
  it('week: an extra item I deleted comes back with their week that needs it', () => {
    const week = (extras: string[], day: number) => [{ id: 'this-week', start: '2027-01-01', mealIds: [], bestBefore: {}, byHand: false, extras, updatedAt: at(day) }]
    const milk = { id: 'milk', name: 'Milk', shop: '', aisle: 'dairy' as const, updatedAt: at(1) }
    const mine: MenuData = { ...emptyMenu(), weeks: week([], 2), extras: [{ ...milk, deleted: true, updatedAt: at(4) }] }
    const choice = { all: false, keys: ['week'] }
    for (const decide of [false, true]) {
      const list = incoming(SHARE_MEALS, mine, SHARE_MEALS.toRecords({ ...emptyMenu(), weeks: week(['milk'], 3), extras: [milk] }), choice, { last: null, decide })
      const next = takeIn(SHARE_MEALS, mine, list)
      expect(next.extras).toMatchObject([{ name: 'Milk' }])
      expect(next.extras?.[0].deleted).toBeUndefined()
      expect(next.extras![0].updatedAt > at(4)).toBe(true)
    }
  })
})
