import { withoutTimes } from './weekChanges.ts'
import { currentWeek } from './currentWeek.ts'
import { plannedSlots } from './slots.ts'
import type { MenuData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

export function menuContext(data: MenuData): AskAiContext[] {
  // Preferences part
  const prefsPart = data.prefs?.find(p => !p.deleted)
  const likesPart = data.likes?.find(l => !l.deleted && l.text.trim() !== '')
  const prefsLines = [prefsPart ? JSON.stringify(prefsPart) : '', likesPart ? 'Our preferences, in our own words: ' + likesPart.text : '']
  const prefsText = prefsLines.filter(line => line !== '').join('\n')
  
  // Meals part
  const meals = data.meals.filter(m => !m.deleted)
  const mealsText = meals.length > 0 ? JSON.stringify(meals) : ''
  
  // Week part
  const weekPart = currentWeek(data)
  const weekText = [weekPart ? JSON.stringify(withoutTimes(weekPart)) : '', data.planned === undefined ? '' : 'The meals we plan each day: ' + plannedSlots(data).join(', ')].filter(line => line !== '').join('\n')
  
  // Freezer part
  const freezer = (data.freezer ?? []).filter(i => !i.deleted)
  
  return [
    { label: 'Our food preferences', text: prefsText },
    { label: 'My meals', text: mealsText },
    { label: 'This week', text: weekText },
    { label: 'My freezer snacks', text: freezer.length > 0 ? JSON.stringify(freezer) : '' },
  ]
}
