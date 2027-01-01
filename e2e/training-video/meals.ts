/** Made-up meals for a training video, put in with the app's own code so the saved file is always today's format. */
import { blankIngredient } from '../../src/menu/ingredients.ts'
import { addIngredient, addMeal } from '../../src/menu/meals.ts'
import { exportJson, parseJson } from '../../src/menu/transfer.ts'
import { AISLES, emptyMenu, type Aisle, type MenuData } from '../../src/menu/types.ts'

const isAisle = (v: string): v is Aisle => (AISLES as string[]).includes(v)

/** `saved`, what the app has now, with the meals in `text` added; one already there is left as it is. */
export function withMeals(saved: string | null, text: string, now: Date): string {
  let data: MenuData = saved === null ? emptyMenu() : parseJson(saved)
  let meal = ''
  text.slice(text.indexOf('\nmeals:\n') + 8).split('\n').map((l) => l.trim()).filter((l) => l !== '').forEach((line, i) => {
    const id = 'training-' + String(i)
    if (!line.startsWith('- ')) {
      meal = data.meals.some((m) => m.name === line) ? '' : id
      if (meal !== '') data = addMeal(data, line, now, id)
      return
    }
    const [name, amount = '', shop = '', aisle = ''] = line.slice(2).split(',').map((p) => p.trim())
    if (!isAisle(aisle)) throw new Error(`"${line}": the aisle is one of ${AISLES.join(', ')}`)
    if (meal !== '') data = addIngredient(data, meal, { ...blankIngredient(), name, amount, shop, aisle }, now, id)
  })
  return exportJson(data)
}
