// Two people, or two devices, changing the same week at once.
import { describe, expect, it } from 'vitest'
import { addExtra, addExtraToWeek, liveExtras, removeExtraFromWeek } from '../src/menu/extras.ts'
import { toggleHave } from '../src/menu/tickOff.ts'
import { addMeal, deleteMeal } from '../src/menu/meals.ts'
import { SHARE_MEALS } from '../src/menu/shareMeals.ts'
import { exportJson, mergeData, parseJson } from '../src/menu/transfer.ts'
import { saveWeek } from '../src/menu/savedWeeks.ts'
import { emptyMenu, type MenuData, type Week } from '../src/menu/types.ts'
import { beginNext, setFirstDay } from '../src/menu/nextPlan.ts'
import { inPlan } from '../src/menu/plans.ts'
import { currentWeek } from '../src/menu/currentWeek.ts'
import { recordDates, slotMeals, startWeek, togglePick } from '../src/menu/week.ts'
import { joinWeek, stampWeeks, withoutTimes } from '../src/menu/weekChanges.ts'
import { partText } from '../src/shared/sharePartFile.ts'
import { putBack, takeIn } from '../src/shared/shareIncoming.ts'
import { lastSent, readCopy } from '../src/shared/sharedCopy.ts'
import { answersTo, sortIncoming } from '../src/shared/shareReview.ts'
import { newTerms, withAnswers } from '../src/shared/shareTerms.ts'

type Edit = (data: MenuData, now: Date) => MenuData
const time = (minute: number) => new Date(Date.UTC(2027, 0, 1, 10, minute))
/** One change, as the app makes it. */
const change = (data: MenuData, minute: number, edit: Edit) => stampWeeks(data, edit(data, time(minute)), time(minute))
const tick = (key: string): Edit => (d, now) => toggleHave(d, key, now)
const extra = (name: string): Edit => (d, now) => addExtraToWeek(d, { name, shop: '', aisle: 'other' }, now, name)
const pick = (id: string): Edit => (d, now) => togglePick(d, id, now)
const week = (data: MenuData): Week => data.weeks[0]

/** A week both have, with meals to pick from. */
function start(): MenuData {
  let data = change(emptyMenu(), 0, (d, now) => startWeek(d, '2027-01-02', now))
  for (const id of ['tacos', 'soup', 'pie', 'curry', 'stew', 'pasta', 'salad', 'roast']) data = change(data, 0, (d, now) => addMeal(d, id, now, id))
  return change(data, 1, pick('tacos'))
}

const SHARED = { app: SHARE_MEALS, saving: { parse: parseJson, serialise: exportJson, empty: emptyMenu } }
/** Two people sharing everything; each `sync` reads the other's file, then saves one for them, as the app does. */
function pair(data: MenuData, firstDecides = false) {
  const people = [{ data, file: null as string | null, terms: newTerms({ all: true, keys: [] }, firstDecides) }, { data, file: null as string | null, terms: newTerms({ all: true, keys: [] }, false) }]
  const sorted = (who: 0 | 1) => {
    const [me, them] = [people[who], people[1 - who]]
    const copy = them.file === null ? null : readCopy(SHARED, 'them', them.file)
    return { me, records: copy?.records ?? null, sorted: copy === null ? null : sortIncoming(SHARE_MEALS, me.data, copy.records, me.terms, lastSent(SHARED, me.file)) }
  }
  const sync = (who: 0 | 1) => {
    const { me, records, sorted: s } = sorted(who)
    if (s !== null) me.data = takeIn(SHARE_MEALS, me.data, s.take)
    me.file = partText(SHARE_MEALS, me.data, me.terms, lastSent(SHARED, me.file), records)
  }
  return {
    people, sync, review: () => sorted(0).sorted?.review ?? [],
    edit: (who: 0 | 1, minute: number, edit: Edit) => { people[who].data = change(people[who].data, minute, edit) },
    settle: () => { for (const who of [0, 1, 0, 1, 0, 1] as const) sync(who) },
  }
}

describe('two people changing one week at the same time', () => {
  it('keeps the ticks of one while the other adds extra items and picks a meal', () => {
    const p = pair(start())
    p.settle()
    p.edit(1, 5, tick('lime'))
    p.edit(0, 6, extra('tissues'))
    p.edit(1, 7, tick('rice'))
    p.edit(0, 8, pick('soup'))
    p.settle()
    for (const { data } of p.people) expect(week(data)).toMatchObject({ have: ['lime', 'rice'], extras: ['tissues'], mealIds: ['tacos', 'soup'] })
    expect(week(p.people[0].data)).toEqual(week(p.people[1].data))
    const before = p.people.map((x) => x.file)
    p.settle()
    expect(p.people.map((x) => x.file)).toEqual(before)   // and then nothing more is sent
  })
  it('an item put back on the list stays there, and a removed extra item stays off', () => {
    let data = change(start(), 2, tick('lime'))
    data = change(data, 3, extra('tissues'))
    const p = pair(data)
    p.settle()
    p.edit(0, 5, tick('lime'))
    p.edit(0, 6, (d, now) => removeExtraFromWeek(d, 'tissues', now))
    p.edit(1, 7, tick('rice'))
    p.settle()
    for (const { data: d } of p.people) { expect(week(d).have).toEqual(['rice']); expect(week(d).extras).toBeUndefined() }
  })
  it('the newest change to the same thing wins', () => {
    const p = pair(start())
    p.settle()
    p.edit(0, 5, (d, now) => recordDates(d, [{ key: 'milk', date: '2027-01-05' }], now))
    p.edit(1, 6, (d, now) => recordDates(d, [{ key: 'milk', date: '2027-01-06' }], now))
    p.edit(0, 7, tick('lime'))
    p.settle()
    for (const { data } of p.people) expect(week(data)).toMatchObject({ bestBefore: { milk: '2027-01-06' }, have: ['lime'] })
  })
  it('a slow clock does not lose a change made after the other person\'s', () => {
    const p = pair(start())
    p.edit(1, 30, tick('lime'))
    p.settle()
    p.edit(0, 5, tick('lime'))   // untick, on a clock 25 minutes behind
    p.settle()
    for (const { data } of p.people) expect(week(data).have ?? []).toEqual([])
  })
  it('never picks more than seven meals', () => {
    let data = start()
    for (const id of ['soup', 'pie', 'curry', 'stew', 'pasta']) data = change(data, 2, pick(id))
    const p = pair(data)
    p.settle()
    p.edit(0, 5, pick('salad'))
    p.edit(1, 6, pick('roast'))
    p.settle()
    expect(slotMeals(p.people[0].data, 'dinner')).toHaveLength(7)
    expect(withoutTimes(week(p.people[0].data))).toEqual(withoutTimes(week(p.people[1].data)))
  })
  it('a next week started by one keeps what the other did to either week at the same time', () => {
    const p = pair(change(start(), 2, tick('lime')))
    p.settle()
    p.edit(0, 4, tick('rice'))
    p.edit(0, 4, (d, now) => inPlan(d, 1, (next) => togglePick(next, 'soup', now)))
    p.edit(1, 5, (d, now) => beginNext(d, '2027-01-09', false, now))
    p.edit(1, 6, pick('pie'))
    p.settle()
    for (const { data } of p.people) {
      expect(data.weeks.find((w) => w.id === 'this-week')).toMatchObject({ have: ['lime', 'rice'], mealIds: ['tacos'] })
      expect(currentWeek(data)).toMatchObject({ id: 'plan-1', start: '2027-01-09', begun: true })
      expect([...(currentWeek(data)?.mealIds ?? [])].sort()).toEqual(['pie', 'soup'])
      expect(currentWeek(data)?.have).toBeUndefined()
    }
  })
  it('both starting the next week start the same one', () => {
    const p = pair(start())
    p.settle()
    for (const who of [0, 1] as const) p.edit(who, 5 + who, (d, now) => beginNext(d, '2027-01-09', false, now))
    p.settle()
    for (const { data } of p.people) expect(data.weeks.map((w) => w.id).sort()).toEqual(['plan-1', 'this-week'])
  })
  it('a device that was away comes back without undoing anything', () => {
    const away = change(start(), 2, tick('lime'))
    let here = change(away, 3, tick('lime'))
    here = change(here, 60 * 24 * 40, extra('tissues'))
    const back = change(away, 60 * 24 * 41, tick('rice'))
    expect(week(mergeData(back, here))).toMatchObject({ have: ['rice'], extras: ['tissues'] })
    expect(week(mergeData(here, back))).toEqual(week(mergeData(back, here)))
  })
  it('the same item added by both is on the list once, and can be taken off', () => {
    const p = pair(start())
    p.settle()
    const coffee = (id: string, name: string): Edit => (d, now) => addExtraToWeek(d, { name, shop: '', aisle: 'other' }, now, id)
    p.edit(0, 5, coffee('mine', 'Coffee'))
    p.edit(1, 5, coffee('hers', 'coffee'))
    p.edit(1, 6, extra('tissues'))
    p.settle()
    for (const { data } of p.people) {
      expect(week(data).extras).toHaveLength(2)
      expect(liveExtras(data).map((e) => e.name.toLowerCase())).toEqual(['coffee', 'tissues'])
    }
    expect(withoutTimes(week(p.people[0].data))).toEqual(withoutTimes(week(p.people[1].data)))
    const files = p.people.map((x) => x.file)
    p.settle()
    expect(p.people.map((x) => x.file)).toEqual(files)
    const id = liveExtras(p.people[0].data)[0].id
    p.edit(0, 9, (d, now) => removeExtraFromWeek(d, id, now))
    p.settle()
    for (const { data } of p.people) expect(week(data).extras).toEqual(['tissues'])
  })
  it('an item one has saved, but not on the list, is used when the other adds it', () => {
    const p = pair(start())
    p.people[0].data = change(p.people[0].data, 2, (d, now) => addExtra(d, { name: 'Coffee', shop: 'ALDI', aisle: 'pantry' }, now, 'zz'))
    p.edit(1, 5, extra('coffee'))
    p.settle()
    for (const { data } of p.people) { expect(liveExtras(data)).toHaveLength(1); expect(week(data).extras).toEqual([liveExtras(data)[0].id]) }
    expect(liveExtras(p.people[0].data)[0]).toMatchObject({ shop: 'ALDI', aisle: 'pantry' })
  })
  it('a first day changed by one keeps the ticks of the other', () => {
    const p = pair(start())
    p.settle()
    p.edit(1, 4, tick('rice'))
    p.edit(0, 5, (d, now) => setFirstDay(d, '2027-01-03', now))
    p.settle()
    for (const { data } of p.people) expect(week(data)).toMatchObject({ start: '2027-01-03', mealIds: ['tacos'], have: ['rice'] })
  })
  it('a deleted meal leaves the week for both', () => {
    const p = pair(start())
    p.settle()
    p.edit(0, 5, (d, now) => deleteMeal(d, 'tacos', now))
    p.edit(1, 6, tick('lime'))
    p.settle()
    for (const { data } of p.people) expect(week(data)).toMatchObject({ mealIds: [], have: ['lime'] })
  })
})

describe('when one of them decides', () => {
  const waiting = () => {
    const p = pair(start(), true)
    p.settle()
    p.edit(1, 5, tick('lime'))
    p.edit(0, 6, extra('tissues'))
    p.sync(1); p.sync(0)
    expect(p.review()).toHaveLength(1)
    return p
  }
  it('accepting keeps both changes', () => {
    const p = waiting()
    p.people[0].data = takeIn(SHARE_MEALS, p.people[0].data, p.review().flatMap((c) => c.parts))
    p.settle()
    for (const { data } of p.people) expect(week(data)).toMatchObject({ have: ['lime'], extras: ['tissues'] })
    expect(p.review()).toEqual([])
  })
  it('the other person\'s own saved coffee never asks about yours', () => {
    const p = pair(start(), true)
    p.people[1].data = change(p.people[1].data, 2, (d, now) => addExtra(d, { name: 'Coffee', shop: '', aisle: 'other' }, now, 'aa'))
    p.settle()
    p.edit(0, 5, (d, now) => addExtraToWeek(d, { name: 'Coffee', shop: '', aisle: 'other' }, now, 'zz'))
    p.settle()
    expect(p.review()).toEqual([])
    for (const { data } of p.people) expect(week(data).extras).toEqual(['zz'])
  })
  it('a refused saved week does not come back with the next tick', () => {
    const p = pair(start(), true)
    p.settle()
    p.edit(1, 5, (d, now) => saveWeek(d, 'Easy week', now, 'easy'))
    p.sync(1); p.sync(0)
    expect(p.review().flatMap((c) => c.parts.map((x) => x.collection))).toEqual(['savedWeeks'])
    p.people[0].terms = withAnswers(p.people[0].terms, p.review().flatMap((c) => answersTo(c, false)))
    p.edit(1, 6, tick('lime'))
    p.sync(1); p.sync(0)
    expect(p.review().flatMap((c) => c.parts.map((x) => x.collection))).toEqual(['weeks'])
  })
  it('refusing puts the other person\'s week back', () => {
    const p = waiting()
    const refused = p.review()
    p.people[0].terms = withAnswers(p.people[0].terms, refused.flatMap((c) => answersTo(c, false)))
    p.people[0].data = putBack(SHARE_MEALS, p.people[0].data, refused.flatMap((c) => c.parts), time(9))
    p.settle()
    for (const { data } of p.people) { expect(week(data).have).toBeUndefined(); expect(week(data).extras).toEqual(['tissues']) }
  })
})

describe('one person on two devices', () => {
  it('keeps the changes of both, whichever is read first', () => {
    const data = start()
    const phone = change(change(data, 5, tick('lime')), 7, tick('rice'))
    const mac = change(data, 6, extra('tissues'))
    const [a, b] = [mergeData(phone, mac), mergeData(mac, phone)]
    expect(week(a)).toMatchObject({ have: ['lime', 'rice'], extras: ['tissues'] })
    expect(week(b)).toEqual(week(a))
    expect(week(mergeData(a, mac))).toEqual(week(a))
    const twice = [change(phone, 8, (d, now) => addExtraToWeek(d, { name: 'Milk', shop: '', aisle: 'dairy' }, now, 'm1')), change(mac, 9, (d, now) => addExtraToWeek(d, { name: 'milk', shop: '', aisle: 'dairy' }, now, 'm2'))]
    expect(week(mergeData(twice[0], twice[1]))).toEqual(week(mergeData(twice[1], twice[0])))
    expect(liveExtras(mergeData(twice[0], twice[1]))).toHaveLength(2)
    expect(parseJson(exportJson(a))).toEqual(a)
  })
  it('a week from an older version, with no times, is taken whole when it is the newer one', () => {
    const now = week(change(start(), 5, tick('lime')))
    const old: Week = { ...now, have: ['rice'], updatedAt: time(6).toISOString() }
    delete old.changed
    expect(joinWeek(now, old)).toBe(old)
    expect(joinWeek(now, { ...old, updatedAt: time(1).toISOString() })).toBe(now)
  })
  it('a file whose times are not text is refused', () => {
    const data = start()
    expect(() => parseJson(JSON.stringify({ ...data, weeks: [{ ...week(data), changed: { start: 5 } }] }))).toThrow()
  })
})
