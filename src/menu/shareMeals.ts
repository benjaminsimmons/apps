/** What of Menu planner can be ticked to share: each meal, and the week with its shopping list. Freezer snacks, food preferences
 * and saved pages are ticked apart. */
import { live } from '../shared/records.ts'
import type { SavedPage } from '../shared/savedPages.ts'
import { canRead, type Sends, type Shareable } from '../shared/shareParts.ts'
import { exportJson, parseJson } from './transfer.ts'
import { oneOfEach } from './sameExtras.ts'
import { joinWeek, stampWeek } from './weekChanges.ts'
import { isPicked } from './weekLists.ts'
import { isOpen } from './plans.ts'
import { MAX_DAYS } from './types.ts'
import type { Extra, FreezerItem, Likes, Meal, MenuData, Planned, Prefs, SavedWeek, Shop, Week } from './types.ts'

const WEEK = 'week'
const PREFS = 'prefs'
const PAGES = 'pages'
const FREEZER = 'freezer'
/** The collections missing in older files, which stay missing until something is in them. */
const LATER = ['prefs', 'likes', 'planned', 'savedWeeks', 'extras', 'freezer', 'shops', 'pages'] as const

export const SHARE_MEALS: Shareable<MenuData> = {
  items: (data) => [{ key: WEEK, label: 'This week, its shopping list and saved weeks' }, ...live(data.meals).map((m) => ({ key: m.id, label: m.name }))],
  extras: [{ key: FREEZER, label: 'Freezer snacks' }, { key: PREFS, label: 'Food preferences' }, { key: PAGES, label: 'Saved pages' }],
  single: [WEEK],
  wholeBefore: true,
  // A week needs its extra items, its shops and which meals of the day it plans.
  together: ['weeks', 'planned', 'extras', 'shops'],
  keysOf: (collection, record, data) => {
    // A meal in the week, or in a saved one, goes with the week, so its shopping list is whole.
    if (collection === 'meals') return [record.id, ...([...data.weeks.filter((w) => isOpen(data, w)), ...live(data.savedWeeks ?? [])].some((w) => isPicked(w, record.id)) ? [WEEK] : [])]
    if (collection === 'prefs' || collection === 'likes') return [PREFS]
    if (collection === 'pages') return [PAGES]
    // Never with the week alone: one sent only while its batch is planned would stay on the other person's list once it is made.
    if (collection === 'freezer') return [FREEZER]
    // Of the saved extra items, only those on the week's list.
    return collection !== 'extras' || data.weeks.some((w) => isOpen(data, w) && w.extras?.includes(record.id) === true) ? [WEEK] : []
  },
  sends: {
    meals: { name: true, ingredients: true, recipe: true, serves: true, cookFor: true, minutes: true, nutrition: true, tags: true, favourite: true, inactive: true, seasons: true, slots: true } satisfies Sends<Meal>,
    weeks: { start: true, begun: true, size: true, haveDays: true, mealIds: true, breakfastIds: true, lunchIds: true, bestBefore: true, byHand: true, have: true, extras: true, changed: true } satisfies Sends<Week>,
    prefs: { avoid: true, allergies: true, level: true } satisfies Sends<Prefs>,
    likes: { text: true } satisfies Sends<Likes>,
    planned: { slots: true, days: true, counts: true, ahead: true, shopDays: true } satisfies Sends<Planned>,
    savedWeeks: { name: true, mealIds: true, breakfastIds: true, lunchIds: true } satisfies Sends<SavedWeek>,
    extras: { name: true, shop: true, aisle: true } satisfies Sends<Extra>,
    freezer: { name: true, kind: true, ingredients: true, recipe: true, makes: true, low: true, months: true, batches: true, toMake: true } satisfies Sends<FreezerItem>,
    shops: { name: true, order: true } satisfies Sends<Shop>,
    pages: { name: true, html: true, savedOn: true } satisfies Sends<SavedPage>,
  },
  words: {
    meals: { one: 'meal', fields: { name: 'Name', ingredients: 'Ingredients', recipe: 'Recipe', serves: 'Serves', cookFor: 'Cook for', minutes: 'Minutes', nutrition: 'Nutrition', tags: 'Labels', favourite: 'Favourite', inactive: 'Not in use', seasons: 'Seasons', slots: 'Good for' } },
    weeks: { one: 'week', fields: { start: 'First day', begun: 'Started', size: 'Days and meals in it', haveDays: 'Days shopped for', mealIds: 'Dinners picked', breakfastIds: 'Breakfasts picked', lunchIds: 'Lunches picked', bestBefore: 'Best-before dates', byHand: 'Order set by hand', have: 'Ticked off the shopping list', extras: 'Extra items' } },
    prefs: { one: 'food preferences', fields: { avoid: 'Foods to avoid', allergies: 'Allergies', level: 'Recipe level' } },
    likes: { one: 'food likes', fields: { text: 'Likes' } },
    planned: { one: 'meals to plan', fields: { slots: 'Meals to plan', days: 'Days in each plan', counts: 'How many of each meal', ahead: 'Plans ahead', shopDays: 'Days to shop for' } },
    savedWeeks: { one: 'saved week', fields: { name: 'Name', mealIds: 'Dinners', breakfastIds: 'Breakfasts', lunchIds: 'Lunches' } },
    extras: { one: 'extra item', fields: { name: 'Name', shop: 'Shop', aisle: 'Aisle' } },
    freezer: { one: 'freezer snack', fields: { name: 'Name', kind: 'Snack or dessert', ingredients: 'Ingredients', recipe: 'Recipe', makes: 'Portions in a batch', low: 'When to make more', months: 'Months it keeps', batches: 'In the freezer', toMake: 'Batch planned' } },
    shops: { one: 'shop', fields: { name: 'Name', order: 'Order' } },
    pages: { one: 'saved page', fields: { name: 'Name' } },
  },
  joins: { weeks: { times: 'changed', join: (mine, theirs) => joinWeek(mine as Week, theirs as Week), stamp: (before, after, now) => stampWeek(before as Week, after as Week, now) } },
  merging: { atMost: { mealIds: MAX_DAYS, breakfastIds: MAX_DAYS, lunchIds: MAX_DAYS } },
  readable: canRead(parseJson, exportJson),
  needs: (collection, record) => (collection === 'weeks' ? (record as Week).extras ?? [] : []).map((id) => ({ collection: 'extras', id })),
  tidy: oneOfEach,
  toRecords: (d) => ({ meals: d.meals, weeks: d.weeks, prefs: d.prefs ?? [], likes: d.likes ?? [], planned: d.planned ?? [], savedWeeks: d.savedWeeks ?? [], extras: d.extras ?? [], freezer: d.freezer ?? [], shops: d.shops ?? [], pages: d.pages ?? [] }),
  withRecords: (d, r) => {
    const next: MenuData = { ...d, meals: r.meals as Meal[], weeks: r.weeks as Week[], prefs: r.prefs as Prefs[], likes: r.likes as Likes[], planned: r.planned as Planned[], savedWeeks: r.savedWeeks as SavedWeek[], extras: r.extras as Extra[], freezer: r.freezer as FreezerItem[], shops: r.shops as Shop[], pages: r.pages as SavedPage[] }
    for (const name of LATER) if (d[name] === undefined && r[name].length === 0) delete next[name]
    return next
  },
}
