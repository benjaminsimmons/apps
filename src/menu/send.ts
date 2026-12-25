import type { MenuData } from './types.ts'

export function sendData(data: MenuData, mealIds: string[]): MenuData {
  const meals = data.meals.filter((m) => m.deleted !== true && mealIds.includes(m.id))
  return { version: 1, meals, weeks: [] }
}

/** The file's name, such as `3 meals from Ben.json`. */
export function sendName(count: number, from: string): string {
  const name = count === 1 ? 'meal' : 'meals'
  const prefix = from.trim() === '' ? '' : ` from ${from}`
  return `${count} ${name}${prefix}.json`
}
