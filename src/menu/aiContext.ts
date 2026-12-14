import type { MenuData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

export function menuContext(data: MenuData): AskAiContext[] {
  // Preferences part
  const prefsPart = data.prefs?.find(p => !p.deleted)
  const prefsText = prefsPart ? JSON.stringify(prefsPart) : ''
  
  // Meals part
  const meals = data.meals.filter(m => !m.deleted)
  const mealsText = meals.length > 0 ? JSON.stringify(meals) : ''
  
  // Week part
  const weekPart = data.weeks.find(w => !w.deleted)
  const weekText = weekPart ? JSON.stringify(weekPart) : ''
  
  return [
    { label: 'Our food preferences', text: prefsText },
    { label: 'My meals', text: mealsText },
    { label: 'This week', text: weekText },
  ]
}
