// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import { CardsSummaryBox } from '../src/planner/CardsSummaryBox.tsx'
import { cardsBody, TEST_LINE } from './planner-cards-fixtures.ts'

afterEach(cleanup)
const lines = cardsBody.split('\n').length

describe('planner CardsSummaryBox ("Planner: the cards approval page leads with a short summary, with the full cards folded away")', () => {
  it('summary: the saved data, one line per card and the size come first', () => {
    render(<CardsSummaryBox body={cardsBody}><p>{TEST_LINE}</p></CardsSummaryBox>)
    const group = screen.getByRole('group', { name: 'Summary of the cards' })
    expect(within(group).getByText('The saved data changes, in planner-types. The cards say older files still open.')).toBeTruthy()
    expect(within(within(group).getByRole('list', { name: 'What each card does' })).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'planner-types: The saved data\'s shapes. (src/planner/types.ts, 1 rule)',
      'planner-Thing: Shows the thing. (src/planner/Thing.tsx, 2 rules)',
    ])
    expect(within(group).getByText('2 cards and 1 test file; the full text is ' + lines + ' lines. Approve answers the whole document, folded cards and tests included.')).toBeTruthy()
  })
  it('fold: the full text is hidden until asked for, and can be hidden again', async () => {
    render(<CardsSummaryBox body={cardsBody}><p>{TEST_LINE}</p></CardsSummaryBox>)
    expect(screen.queryByText(TEST_LINE)).toBeNull()
    const show = screen.getByRole('button', { name: 'Show the full cards and tests' })
    expect(show.getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(show)
    expect(screen.getByText(TEST_LINE)).toBeTruthy()
    const hide = screen.getByRole('button', { name: 'Hide the full cards and tests' })
    expect(hide.getAttribute('aria-expanded')).toBe('true')
    await userEvent.click(hide)
    expect(screen.queryByText(TEST_LINE)).toBeNull()
  })
  it('locked: the button is off while the full text must stay open', () => {
    render(<CardsSummaryBox body={cardsBody} locked><p>{TEST_LINE}</p></CardsSummaryBox>)
    expect((screen.getByRole('button', { name: 'Show the full cards and tests' }) as HTMLButtonElement).disabled).toBe(true)
  })
  it('no-cards: a document with no cards in the usual form shows in full, with no summary', () => {
    render(<CardsSummaryBox body="Card one"><p>{TEST_LINE}</p></CardsSummaryBox>)
    expect(screen.getByText('This document gives no cards in the usual form, so it shows in full.')).toBeTruthy()
    expect(screen.getByText(TEST_LINE)).toBeTruthy()
    expect([screen.queryByRole('group'), screen.queryByRole('button')]).toEqual([null, null])
  })
})
