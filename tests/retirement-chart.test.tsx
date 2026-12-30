// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ageTicks, shortDollars, ticks } from '../src/retirement/chartScale.ts'
import { PlanChart } from '../src/retirement/PlanChart.tsx'
import type { YearPoint } from '../src/retirement/years.ts'

afterEach(cleanup)
const years: YearPoint[] = Array.from({ length: 41 }, (_, i) => ({ age: 50 + i, savings: 1000 * i, supers: [2000 * i, 500 * i] }))

describe('the chart of savings and super', () => {
  it('has round steps up its side, reaching the most there is', () => {
    expect(ticks(1_230_000)).toEqual([0, 250_000, 500_000, 750_000, 1_000_000, 1_250_000])
    expect(ticks(80_000)).toEqual([0, 20_000, 40_000, 60_000, 80_000])
    expect(ticks(0)).toEqual([0, 1])
    for (const most of [1, 7, 99, 3_333, 45_678, 9_999_999]) {
      const steps = ticks(most)
      expect(steps.at(-1)).toBeGreaterThanOrEqual(most)
      expect(steps.length).toBeLessThanOrEqual(6)
    }
  })
  it('writes amounts short and picks ages that fit', () => {
    expect([0, 500, 62_500, 250_000, 1_500_000, 2_000_000].map(shortDollars)).toEqual(['$0', '$500', '$62.5k', '$250k', '$1.5m', '$2m'])
    expect(ageTicks(42, 95)).toEqual([50, 60, 70, 80, 90])
    expect(ageTicks(63, 90)).toEqual([65, 70, 75, 80, 85, 90])
  })
  it('reads out the year the slider is on, starting where you stop work', () => {
    render(<PlanChart years={years} retireAge={60} />)
    const amounts = () => screen.getAllByRole('definition').map((d) => d.textContent)
    expect(amounts()).toEqual(['$10,000', '$20,000', '$5,000'])
    fireEvent.change(screen.getByRole('slider', { name: 'At age 60' }), { target: { value: '70' } })
    expect(amounts()).toEqual(['$20,000', '$40,000', '$10,000'])
    expect(screen.getByRole('slider').getAttribute('aria-valuetext')).toBe('Age 70: Savings outside super $20,000, Your super $40,000, Partner\'s super $10,000')
    expect(screen.getByText('You stop work')).toBeTruthy()
  })
  it('leaves out the partner when there is none, and needs two years to draw', () => {
    const { container, rerender } = render(<PlanChart years={years.map((y) => ({ ...y, supers: [y.supers[0]] }))} retireAge={50} />)
    expect(container.querySelectorAll('polyline')).toHaveLength(2)
    expect(screen.queryByText('You stop work')).toBeNull()
    rerender(<PlanChart years={years.slice(0, 1)} retireAge={50} />)
    expect(container.innerHTML).toBe('')
  })
})
