// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { RestBar, RestStart } from '../src/exercise/RestTimer.tsx'
import { REST_LENGTH_KEY, useRest } from '../src/exercise/useRest.ts'

function Both() {
  const rest = useRest()
  return <><RestStart rest={rest} /><RestBar rest={rest} /></>
}
beforeEach(() => { localStorage.clear(); vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })
const pass = (ms: number) => act(() => { vi.advanceTimersByTime(ms) })
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('counts down, says when the rest is over, and is put away', () => {
  render(<Both />)
  expect(screen.queryByRole('timer')).toBeNull()
  press('Start rest')
  expect(screen.getByRole('timer').textContent).toBe('Rest: 1:00')
  pass(15_000)
  expect(screen.getByRole('timer').textContent).toBe('Rest: 0:45')
  expect(screen.getByRole('status').textContent).toBe('')
  pass(45_000)
  expect(screen.getByRole('timer').textContent).toBe('Rest over')
  expect(screen.getByRole('status').textContent).toBe('Rest over. Start your next set.')
  press('Dismiss')
  expect(screen.queryByRole('timer')).toBeNull()
})
it('is stopped early, and started again from the full length', () => {
  render(<Both />)
  press('Start rest')
  pass(20_000)
  press('Stop')
  expect(screen.queryByRole('timer')).toBeNull()
  pass(60_000)
  expect(screen.getByRole('status').textContent).toBe('')
  press('Start rest')
  expect(screen.getByRole('timer').textContent).toBe('Rest: 1:00')
})
it('remembers the length, and ignores a saved one it does not offer', () => {
  const first = render(<Both />)
  fireEvent.change(screen.getByLabelText('Rest between sets'), { target: { value: '90' } })
  first.unmount()
  const second = render(<Both />)
  press('Start rest')
  expect(screen.getByRole('timer').textContent).toBe('Rest: 1:30')
  second.unmount()
  localStorage.setItem(REST_LENGTH_KEY, '7')
  render(<Both />)
  expect((screen.getByLabelText('Rest between sets') as HTMLSelectElement).value).toBe('60')
})
