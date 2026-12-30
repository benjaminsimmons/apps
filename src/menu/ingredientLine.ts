import { isUnit } from './addAmounts.ts'

export interface IngredientLine {
  name: string
  amount: string
}

const NUMBER = '(?:\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?\\s*[¼⅓½⅔¾]?|[¼⅓½⅔¾])'
/** One number, a range such as "2-3", or a pack such as "2 x 400". */
const START = new RegExp('^(' + NUMBER + '(?:\\s*(?:-|–|to|x|×)\\s*' + NUMBER + ')?)\\s*(.*)$', 'i')

/** Words that only say what kind, one or more in a row. */
const DESCRIBING = /^(?:(?:\w+(?:less|ed)|large|small|medium|big|ripe|fresh|firm|lean|free-range)\s*)+$/i

/** Splits "500g beef mince, crumbled" into "500 g" and "beef mince". What follows a comma, and anything in brackets, is how to prepare it, which the recipe says too. */
export function readIngredient(line: string): IngredientLine {
  const text = line.replace(/\([^)]*\)/g, ' ').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/\s+/g, ' ').trim()
  const m = text.match(START)
  let amount = ''
  let rest = text
  if (m !== null) {
    amount = m[1].trim()
    rest = m[2]
    // "2 x 400g tins" has two units; anything else has one.
    for (let i = 0; i < (/[x×]/i.test(amount) ? 2 : 1); i += 1) {
      const word = rest.match(/^([a-z]+)\.?(?:\s+|$)/i)
      if (word === null || !isUnit(word[1])) break
      amount += ' ' + word[1]
      rest = rest.slice(word[0].length)
    }
    // "500 g / 1 lb beef" gives the same amount twice.
    rest = rest.replace(new RegExp('^\\/\\s*' + NUMBER + '\\s*[a-z]+\\.?\\s+', 'i'), '')
  }
  // "boneless, skinless chicken" is not named yet at the comma.
  const named = !DESCRIBING.test(rest.split(',')[0].trim())
  const name = (named ? rest.replace(/\s*,.*$/, '') : rest).replace(/^of\s+/i, '').replace(/,?\s+(?:to taste|to serve|for serving|optional)$/i, '').trim()
  return { name, amount }
}
