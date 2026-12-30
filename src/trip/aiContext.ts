import type { TripData } from './types.ts'
import type { AskAiContext } from '../shared/AskAiPanel.tsx'

const asText = <T extends { deleted?: boolean }>(list: T[]): string => {
  const live = list.filter((r) => r.deleted !== true)
  return live.length > 0 ? JSON.stringify(live) : ''
}

export function tripContext(data: TripData): AskAiContext[] {
  return [
    { label: 'My trips', text: asText(data.trips) },
    { label: 'Bookings', text: asText(data.bookings) },
    { label: 'To-dos and packing lists', text: asText(data.todos) },
  ]
}
