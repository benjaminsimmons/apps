import { readIngredient } from './ingredientLine.ts'

/** A pasted recipe sorted into its parts, each to be checked before it is a meal. */
export interface RecipeParts {
  name: string
  serves: number | null
  minutes: number | null
  /** One per line, as written on the page. */
  ingredients: string[]
  method: string
}

const INGREDIENTS = /^ingredients\b.{0,20}$/i
const METHOD = /^(?!.*\btime\b)(?:method|directions?|instructions?|preparation|steps|how to (?:make|cook)(?: it)?)\b.{0,20}$/i
/** Where the recipe is over and the rest of the page begins. */
const AFTER = /^(?:notes?|recipe notes|nutrition(?:al)?(?: information| facts)?|comments?|reviews?|leave a (?:comment|reply|review)|you (?:may|might) also like|related(?: recipes)?|did you make this.*|share this.*)\s*:?$/i
/** Buttons and labels that come along when a page is copied. */
const CLUTTER = /^(?:jump to recipe|print(?: recipe)?|save(?: recipe)?|pin(?: recipe)?|share|rate|home|recipes?|menu|search|skip to .*|advertisement|(?:de)?select all|us customary|metric|(?:\d+(?:\.\d+)?x\s*)+|cook mode.*|https?:\/\/\S+)$/i

const clean = (line: string) => line.replace(/^[\s•·▢☐□*–-]+/, '').replace(/\s+/g, ' ').trim()

function servesIn(text: string): number | null {
  const m = text.match(/\b(?:serves|servings?|yields?|makes|feeds)\b[^\d\n]{0,12}(\d{1,2})\b/i) ?? text.match(/\b(\d{1,2})\s+(?:servings?|people|serves)\b/i)
  return m === null || Number(m[1]) === 0 ? null : Number(m[1])
}

function minutesIn(text: string): number | null {
  const m = text.match(/\b(?:total(?: time)?|ready in)\b[^\d\n]{0,12}\n?\s*(\d+)\s*(h|m)\w*(?:\s*(?:and\s*)?(\d+)\s*m)?/i)
  if (m === null) return null
  const minutes = m[2].toLowerCase() === 'h' ? Number(m[1]) * 60 + Number(m[3] ?? 0) : Number(m[1])
  return minutes === 0 ? null : minutes
}

/** Some pages put each amount on a line of its own, above what it is for. */
function joinAmounts(lines: string[]): string[] {
  const out: string[] = []
  let held = ''
  for (const line of lines) {
    const { name, amount } = readIngredient(line)
    // "10 cloves" is a thing of its own when the next line has its own amount.
    if (held !== '' && amount !== '') {
      out.push(held)
      held = ''
    }
    if (name === '' && amount !== '') held = line
    else {
      out.push((held + ' ' + line).trim())
      held = ''
    }
  }
  return held === '' ? out : [...out, held]
}

/** Sorts text copied from a web page into a recipe. Without headings, lines that start with an amount are the ingredients and what follows the last is the method. */
export function readRecipe(text: string): RecipeParts {
  const lines = text.split(/\r?\n/).map(clean).filter((l) => l !== '' && !CLUTTER.test(l))
  const heading = lines.findIndex((l) => INGREDIENTS.test(l))
  const from = heading + 1
  const step = /^(?:step\s*)?\d+[.):]\s|^step\s*\d+$/i
  let methodAt = lines.findIndex((l, i) => i >= from && METHOD.test(l))
  let start = from
  let until = methodAt
  if (heading === -1) {
    const amounts = lines.flatMap((l, i) => (l.length < 90 && !step.test(l) && (methodAt === -1 || i < methodAt) && readIngredient(l).amount !== '' && readIngredient(l).name !== '' && servesIn(l) === null && !/^\d+\s*(?:h|hrs?|hours?|m|mins?|minutes?)\b/i.test(l) ? [i] : []))
    start = amounts[0] ?? lines.length
    until = methodAt === -1 ? (amounts[amounts.length - 1] ?? lines.length) + 1 : methodAt
  }
  if (until === -1) {
    // An Ingredients heading but none for the method: it starts at the first step, or the first long line.
    const at = lines.findIndex((l, i) => i > from && (step.test(l) || l.length > 90))
    until = at === -1 ? lines.length : at
  }
  if (methodAt === -1) methodAt = until - 1
  const rest = lines.slice(methodAt + 1)
  const over = rest.findIndex((l) => AFTER.test(l))
  const name = lines.slice(0, heading === -1 ? start : heading).find((l) => l.length > 2 && l.length <= 100) ?? ''
  return {
    name, serves: servesIn(lines.join('\n')), minutes: minutesIn(lines.join('\n')),
    // "For the sauce:" is a heading, not something to buy.
    ingredients: joinAmounts(lines.slice(start, until).filter((l) => !l.endsWith(':') && !/^(?:serves|servings?|makes|yields?)\b/i.test(l) && !/^(?:for the \w+(?: \w+)?|(?:to|for) (?:serve|serving|garnish))$/i.test(l) && !AFTER.test(l))),
    method: (over === -1 ? rest : rest.slice(0, over)).join('\n'),
  }
}
