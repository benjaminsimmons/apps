# menu prefs.ts

**File:** `src/menu/prefs.ts`
**Tests:** `tests/menu-prefs.test.ts`
**Depends on:** `src/menu/types.ts`, `src/shared/records.ts`

## Purpose
The household's food preferences: foods to avoid (for example lactose free, no onion, no garlic), allergies (for
example peanuts), and how involved recipes may be. Reads and saves them, turns them into lines every Gemini ask
includes, and finds, in code, which of them a meal's ingredients clash with. Part of #274 (Menu planner: food
preferences, allergies and recipe level, passed to Gemini).

## Interface
```ts
import type { MenuData, RecipeLevel } from './types.ts'

export interface PrefsInput {
  avoid: string[]
  allergies: string[]
  level: RecipeLevel
}

export const NO_PREFS: PrefsInput
export const PREFS_MAX = 30

export function currentPrefs(data: MenuData): PrefsInput
export function splitList(text: string): string[]
export function setPrefs(data: MenuData, input: PrefsInput, now: Date): MenuData
export function prefsLines(prefs: PrefsInput): string[]
export function clashes(meal: { name: string; ingredients: { name: string }[] }, prefs: PrefsInput): string[]
```

## Rules
- **current**: `currentPrefs` gives the live record whose id is `PREFS_ID` (as `{ avoid, allergies, level }`), or `NO_PREFS` (`{ avoid: [], allergies: [], level: 'normal' }`) when there is none.
- **split**: `splitList` splits on commas, semicolons and line breaks, trims each part and drops blank ones.
- **set**: `setPrefs` cleans each list (trimmed, blanks dropped, each cut to 60 characters, repeats ignoring case dropped keeping the first, at most `PREFS_MAX`) and gives the data with `prefs` holding one record `{ id: PREFS_ID, updatedAt: now.toISOString(), avoid, allergies, level }`. The input data is not changed.
- **lines**: `prefsLines` gives, in order: when there are allergies, `Allergies in the household: <list>. Never include these, or anything made from them.`; when there are foods to avoid, `They do not eat: <list>. Leave these out.`; then one line for the level: simple `Keep recipes simple: few ingredients and few steps.`, normal `Recipes should be everyday home cooking.`, advanced `Recipes can be more involved, with more ingredients and techniques.` Lists are joined with `, `.
- **clashes**: `clashes` gives the allergies then the foods to avoid, as written, that the meal's name or any ingredient name contains, each once. A written word is matched by its key: lower case, without a leading `no ` or `non-` and a trailing ` free` or `-free`, and singular (`peanuts` → `peanut`, `tomatoes` → `tomato`). The key matches a whole word, with or without a plural `s` or `es`, so `nut` does not match `nutmeg` or `coconut`. A few keys also match related foods, listed in `RELATED` in the Shape: lactose and dairy match milk, cheese and the like; gluten matches flour, bread, pasta and the like; onion matches shallot, leek and chive; and so on.

## Shape
The whole file, exactly:
```ts
import { PREFS_ID, type MenuData, type Prefs, type RecipeLevel } from './types.ts'

export interface PrefsInput {
  avoid: string[]
  allergies: string[]
  level: RecipeLevel
}

export const NO_PREFS: PrefsInput = { avoid: [], allergies: [], level: 'normal' }
export const PREFS_MAX = 30

const DAIRY = ['milk', 'cream', 'cheese', 'butter', 'yoghurt', 'yogurt', 'parmesan', 'mozzarella', 'cheddar', 'feta', 'ricotta', 'ghee']

/** Foods a written preference also rules out, by its key. */
const RELATED: Record<string, string[]> = {
  lactose: DAIRY,
  dairy: DAIRY,
  milk: DAIRY,
  gluten: ['wheat', 'flour', 'bread', 'pasta', 'spaghetti', 'noodle', 'couscous', 'barley', 'rye', 'tortilla', 'wrap', 'breadcrumb'],
  onion: ['shallot', 'leek', 'chive', 'spring onion'],
  peanut: ['satay'],
  nut: ['almond', 'cashew', 'walnut', 'pecan', 'hazelnut', 'pistachio', 'macadamia', 'peanut', 'satay'],
  egg: ['mayonnaise', 'mayo'],
  shellfish: ['prawn', 'shrimp', 'crab', 'lobster', 'mussel', 'oyster', 'scallop', 'squid'],
}

const LEVEL_LINES: Record<RecipeLevel, string> = {
  simple: 'Keep recipes simple: few ingredients and few steps.',
  normal: 'Recipes should be everyday home cooking.',
  advanced: 'Recipes can be more involved, with more ingredients and techniques.',
}

export function currentPrefs(data: MenuData): PrefsInput {
  const found = (data.prefs ?? []).find((p) => p.id === PREFS_ID && p.deleted !== true)
  return found === undefined ? NO_PREFS : { avoid: found.avoid, allergies: found.allergies, level: found.level }
}

export function splitList(text: string): string[] {
  return text.split(/[,;\n]/).map((part) => part.trim()).filter((part) => part !== '')
}

function cleanList(list: string[]): string[] {
  const seen = new Set<string>()
  const kept: string[] = []
  for (const item of list) {
    const text = item.trim().slice(0, 60)
    if (text === '' || seen.has(text.toLowerCase())) continue
    seen.add(text.toLowerCase())
    kept.push(text)
    if (kept.length === PREFS_MAX) break
  }
  return kept
}

export function setPrefs(data: MenuData, input: PrefsInput, now: Date): MenuData {
  const record: Prefs = {
    id: PREFS_ID,
    updatedAt: now.toISOString(),
    avoid: cleanList(input.avoid),
    allergies: cleanList(input.allergies),
    level: input.level,
  }
  return { ...data, prefs: [record] }
}

export function prefsLines(prefs: PrefsInput): string[] {
  const lines: string[] = []
  if (prefs.allergies.length > 0) lines.push('Allergies in the household: ' + prefs.allergies.join(', ') + '. Never include these, or anything made from them.')
  if (prefs.avoid.length > 0) lines.push('They do not eat: ' + prefs.avoid.join(', ') + '. Leave these out.')
  lines.push(LEVEL_LINES[prefs.level])
  return lines
}

function keyOf(word: string): string {
  let key = word.trim().toLowerCase().replace(/^(no |non-)/, '').replace(/( free|-free)$/, '').trim()
  if (key.endsWith('oes')) key = key.slice(0, -2)
  else if (key.endsWith('s') && !key.endsWith('ss') && key.length > 3) key = key.slice(0, -1)
  return key
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function mentions(text: string, food: string): boolean {
  return new RegExp('\\b' + escape(food) + '(s|es)?\\b').test(text)
}

export function clashes(meal: { name: string; ingredients: { name: string }[] }, prefs: PrefsInput): string[] {
  const text = [meal.name, ...meal.ingredients.map((i) => i.name)].join('\n').toLowerCase()
  const found: string[] = []
  for (const word of [...prefs.allergies, ...prefs.avoid]) {
    const key = keyOf(word)
    if (key === '' || found.includes(word)) continue
    const foods = [key, ...(RELATED[key] ?? [])]
    if (foods.some((food) => mentions(text, food))) found.push(word)
  }
  return found
}
```

## Out of scope
The preferences page (`PrefsView.tsx`), saving (the `setPrefs` action), and the Gemini asks that use `prefsLines`.
