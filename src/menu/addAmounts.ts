/** Other ways to write a unit. */
const SAME: Record<string, string> = {
  gram: 'g', gm: 'g', kilogram: 'kg', kilo: 'kg', millilitre: 'ml', litre: 'l', tablespoon: 'tbsp', tbs: 'tbsp', teaspoon: 'tsp',
}
/** Units written as short forms, which take no "s"; metric ones are never written as fractions. */
const METRIC = ['g', 'kg', 'ml', 'l']
const SHORT = [...METRIC, 'tbsp', 'tsp', 'oz', 'lb', '']
/** Words that take an "s". Any other word, such as "large", is left as typed. */
const WORDS = ['cup', 'tin', 'can', 'clove', 'bunch', 'slice', 'packet', 'pack', 'jar', 'bottle', 'head', 'stick', 'sprig', 'pinch', 'punnet', 'bag', 'box', 'tub', 'fillet', 'piece',
  'rasher', 'stalk', 'block', 'carton', 'sheet', 'cube', 'dash']
const FRACTIONS: [number, string][] = [[1 / 4, '1/4'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [3 / 4, '3/4']]
const GLYPHS: Record<string, string> = { '¼': '1/4', '⅓': '1/3', '½': '1/2', '⅔': '2/3', '¾': '3/4' }

interface Read { count: number, unit: string }

/** "Tablespoons" as "tbsp", and any other word in its single form. */
function unitOf(typed: string): string {
  const word = typed.toLowerCase()
  const one = /(?:ch|sh|x)es$/.test(word) ? word.slice(0, -2) : word.length > 2 ? word.replace(/s$/, '') : word
  return SAME[one] ?? (word === 'tbs' ? 'tbsp' : one)
}

/** True for a word that says how something is measured, such as "g", "cups" or "tins". */
export function isUnit(word: string): boolean {
  const unit = unitOf(word)
  return unit !== '' && (SHORT.includes(unit) || WORDS.includes(unit))
}

/** "1 1/2 cups" as 1.5 of "cup"; null for anything that is not one number and at most one word, such as "a handful" or "2 x 400 g tins". */
function read(amount: string): Read | null {
  const plain = amount.trim().replace(/[¼⅓½⅔¾]/g, (c) => ' ' + GLYPHS[c]).trim()
  const m = plain.match(/^(?:(\d+) +(?=\d+\/\d))?(\d+(?:\.\d+)?)(?:\/(\d+))? *([a-z]*)\.?$/i)
  if (m === null || Number(m[3] ?? 1) === 0) return null
  // T is a tablespoon and t a teaspoon, too easily mixed up to add.
  if (/^t$/i.test(m[4])) return null
  const unit = unitOf(m[4])
  if (!SHORT.includes(unit) && !WORDS.includes(unit)) return null
  return { count: Number(m[1] ?? 0) + Number(m[2]) / Number(m[3] ?? 1), unit }
}

/** `1 1/2`, or `1.5` when it is not to be a fraction. */
function numberText(count: number, fractions: boolean): string {
  const whole = Math.floor(count + 0.01)
  const part = fractions ? FRACTIONS.find(([n]) => Math.abs(count - whole - n) < 0.01) : undefined
  return part === undefined ? String(Math.round(count * 100) / 100) : (whole > 0 ? whole + ' ' : '') + part[1]
}

function written({ count, unit }: Read): string {
  const number = numberText(count, !METRIC.includes(unit))
  const many = count > 1 && !SHORT.includes(unit)
  return (number + ' ' + unit + (many ? /(?:ch|sh|x)$/.test(unit) ? 'es' : 's' : '')).trim()
}

/** Adds up the amounts in the same unit: "2 tbsp", "2 tbsp" and "1 tin" become "4 tbsp" and "1 tin". An amount with nothing to add to stays as it was typed. */
export function addAmounts(amounts: string[]): string[] {
  const groups = new Map<string, { typed: string[], total: Read | null }>()
  for (const typed of amounts) {
    const amount = read(typed)
    const key = amount === null ? 'as typed: ' + typed : amount.unit
    const group = groups.get(key)
    if (group === undefined) groups.set(key, { typed: [typed], total: amount })
    else {
      group.typed.push(typed)
      if (group.total !== null && amount !== null) group.total = { ...amount, count: group.total.count + amount.count }
    }
  }
  return [...groups.values()].flatMap(({ typed, total }) => (typed.length === 1 || total === null ? typed : [written(total)]))
}

const COUNT = '((?:\\d+\\s+)?\\d+\\/\\d+|\\d+(?:\\.\\d+)?(?:\\s*[¼⅓½⅔¾])?|[¼⅓½⅔¾])'
const RANGE = new RegExp('^' + COUNT + '(\\s*(?:-|–|to)\\s*)' + COUNT + '(?!\\d)(.*)$', 'i')
const PACKS = new RegExp('^' + COUNT + '(\\s*[x×]\\s*.*)$', 'i')
/** A number followed by words with no other number in them, such as "2 large" or "1 heaped tsp". */
const COUNTED = new RegExp('^' + COUNT + '(\\s+[a-z][^\\d]*)$', 'i')

/** Changes only the numbers that count: both ends of "2-3 cloves", and the packs in "2 x 400 g tins". Anything else stays as typed. */
function scaleStart(typed: string, by: number): string {
  const scaled = (count: string) => numberText((read(count)?.count ?? 0) * by, true)
  const text = typed.trim()
  const range = text.match(RANGE)
  if (range !== null) return scaled(range[1]) + range[2] + scaled(range[3]) + range[4]
  const counted = text.match(PACKS) ?? text.match(COUNTED)
  return counted === null ? typed : scaled(counted[1]) + counted[2]
}

/** True when the amount has a number to multiply, so not for "a handful" or for none. */
export function canScale(typed: string): boolean {
  return scaleAmount(typed, 2) !== typed
}

/** The amount for more or fewer people: "500 g" for half as many again is "750 g". One that cannot be read, such as "a handful", stays as typed. */
export function scaleAmount(typed: string, by: number): string {
  if (by === 1) return typed
  const amount = read(typed) ?? read(typed.replace(/\([^)]*\)/g, ''))
  if (amount === null) return scaleStart(typed, by)
  const count = amount.count * by
  // Nobody weighs out 333.33 g.
  return written({ ...amount, count: ['g', 'ml'].includes(amount.unit) && count >= 10 ? Math.round(count) : count })
}
