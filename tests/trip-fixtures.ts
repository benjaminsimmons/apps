import type { Booking, Todo, Trip, TripData } from '../src/trip/types.ts'

/** Made-up sample data for the Trip planner tests. */
export const NOW = new Date('2027-01-10T09:00:00.000Z')
export const STAMP = '2027-01-01T00:00:00.000Z'

export function sampleTrip(id: string, over: Partial<Trip> = {}): Trip {
  return { id, name: 'Lisbon', start: '2027-01-22', end: '2027-01-25', updatedAt: STAMP, ...over }
}

export function sampleBooking(id: string, tripId: string, over: Partial<Booking> = {}): Booking {
  return {
    id, tripId, type: 'flight', title: 'Flight to Lisbon', date: '2027-01-22', time: '07:40',
    place: 'Heathrow', ref: 'ABC123', notes: '', booked: true, updatedAt: STAMP, ...over,
  }
}

export function sampleTodo(id: string, tripId: string, over: Partial<Todo> = {}): Todo {
  return { id, tripId, title: 'Order euros', done: false, updatedAt: STAMP, ...over }
}

export function sampleData(): TripData {
  return {
    version: 1,
    trips: [sampleTrip('lis'), sampleTrip('snow', { name: 'Snowdonia', start: '2027-03-12', end: '2027-03-14' })],
    bookings: [
      sampleBooking('b1', 'lis'),
      sampleBooking('b2', 'lis', { type: 'stay', title: 'Casa Alfama', time: '15:00', place: 'Alfama', ref: '', booked: true }),
      sampleBooking('b3', 'lis', { type: 'activity', title: 'Tram 28 tour', date: '2027-01-23', time: '10:00', ref: '' }),
      sampleBooking('b4', 'lis', { type: 'stay', title: 'Hotel for the last night', date: '2027-01-24', time: '', ref: '', booked: false }),
    ],
    todos: [sampleTodo('t1', 'lis'), sampleTodo('t2', 'lis', { title: 'Renew travel insurance', done: true })],
  }
}
