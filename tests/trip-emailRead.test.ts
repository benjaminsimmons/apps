import { describe, expect, it } from 'vitest'
import { bookingPrompt, parseBookingReply } from '../src/trip/emailRead.ts'

describe('email read', () => {
  it('prompt', () => {
    const p = bookingPrompt('  Your flight ABC123 departs 22 Jan 07:40  ')
    const lines = p.split('\n')
    expect(lines[0]).toBe('Read this booking confirmation email and reply with only a JSON object, no other text.')
    expect(lines[1]).toBe('If the email is not a booking confirmation, reply with {} and nothing else.')
    expect(lines[2]).toContain('type (one of flight, stay, train, car, activity, other)')
    expect(lines[2]).toContain('date (YYYY-MM-DD; for a stay the check-in date)')
    expect(lines[3]).toBe('A date like 04/02/2027 from a US company (Amtrak, United, Delta, Marriott) is month/day; otherwise day/month.')
    expect(lines[4]).toBe('Leave a key out when the email does not say.')
    expect(lines[5]).toBe('Email:')
    expect(lines[6]).toBe('Your flight ABC123 departs 22 Jan 07:40')
  })
  it('find-json', () => {
    expect(parseBookingReply('```json\n{"title": "Flight to Lisbon"}\n```')).toEqual({ title: 'Flight to Lisbon' })
    expect(parseBookingReply('no booking here')).toBeNull()
    expect(parseBookingReply('{not json}')).toBeNull()
  })
  it('fields', () => {
    expect(parseBookingReply(JSON.stringify({
      type: 'flight', title: ' Flight to Lisbon ', date: '2027-01-22', time: '07:40', place: ' Heathrow ', ref: 'ABC123', price: 99,
    }))).toEqual({ type: 'flight', title: 'Flight to Lisbon', date: '2027-01-22', time: '07:40', place: 'Heathrow', ref: 'ABC123' })
    expect(parseBookingReply(JSON.stringify({ type: 'boat', title: 'Ferry', date: '22/01/2027', time: '7.40', ref: ' ' }))).toEqual({ title: 'Ferry' })
  })
  it('empty', () => {
    expect(parseBookingReply('{"price": 3}')).toBeNull()
    expect(parseBookingReply('{}')).toBeNull()
  })
})
