import { live } from '../shared/records.ts'
import { NO_TRIP } from './trips.ts'
import { TripError, type TripData } from './types.ts'

export const COST_BAD = 'Enter the cost as an amount in dollars, such as 250 or 89.50.'
export const BUDGET_BAD = 'Enter the budget as an amount in dollars, such as 3000.'

const MONEY = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD', minimumFractionDigits: 0, maximumFractionDigits: 2 })

/** `$250` or `$89.50`. */
export function money(amount: number): string {
  return MONEY.format(amount).replace(/(\.\d)$/, '$10')
}

/** True for an amount of dollars, with at most two decimals. */
export function isAmount(amount: number): boolean {
  return Number.isFinite(amount) && amount >= 0 && amount <= 10_000_000 && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6
}

export interface TripCosts {
  total: number
  /** How many bookings have a cost, and how many have none. */
  priced: number
  unpriced: number
  budget: number | null
}

export function tripCosts(data: TripData, tripId: string): TripCosts {
  const bookings = live(data.bookings).filter((b) => b.tripId === tripId)
  const costs = bookings.flatMap((b) => (b.cost === undefined ? [] : [b.cost]))
  // Added in cents, so 0.1 and 0.2 make 0.3.
  const total = costs.reduce((sum, c) => sum + Math.round(c * 100), 0) / 100
  return { total, priced: costs.length, unpriced: bookings.length - costs.length, budget: live(data.trips).find((t) => t.id === tripId)?.budget ?? null }
}

/** How the total compares with the budget, for example `$400 of $3,000, so $2,600 is left.` */
export function budgetText({ total, budget }: TripCosts): string {
  if (budget === null) return money(total) + ' so far.'
  const left = Math.round((budget - total) * 100) / 100
  return money(total) + ' of ' + money(budget) + (left < 0 ? ', so ' + money(-left) + ' over budget.' : ', so ' + money(left) + ' is left.')
}

/** Sets the trip's budget; null takes it off. */
export function setBudget(data: TripData, tripId: string, budget: number | null, now: Date): TripData {
  const trip = data.trips.find((t) => t.id === tripId)
  if (trip === undefined || trip.deleted) throw new TripError(NO_TRIP)
  if (budget !== null && !isAmount(budget)) throw new TripError(BUDGET_BAD)
  const updated = { ...trip, updatedAt: now.toISOString() }
  delete updated.budget
  if (budget !== null) updated.budget = budget
  return { ...data, trips: data.trips.map((t) => (t.id === tripId ? updated : t)) }
}
