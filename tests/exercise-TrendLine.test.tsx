// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TrendLine } from '../src/exercise/TrendLine.tsx'

const POINTS = [{ x: 10, y: 90 }, { x: 150, y: 50 }, { x: 290, y: 10 }]

describe('TrendLine', () => {
  it('svg', () => {
    const { container } = render(<TrendLine points={POINTS} label="Best set each day for Chair squat" />)
    const svg = container.querySelector('svg')
    expect(svg?.getAttribute('class')).toBe('trend')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 300 100')
    expect(svg?.hasAttribute('width')).toBe(false)
    expect(svg?.hasAttribute('height')).toBe(false)
    expect(screen.getByRole('img', { name: 'Best set each day for Chair squat' })).toBe(svg)
    expect(svg?.firstElementChild?.tagName).toBe('title')
    expect(svg?.firstElementChild?.textContent).toBe('Best set each day for Chair squat')
  })
  it('axis', () => {
    const { container } = render(<TrendLine points={POINTS} label="x" />)
    const line = container.querySelector('svg > line.trend-axis')
    expect([line?.getAttribute('x1'), line?.getAttribute('y1'), line?.getAttribute('x2'), line?.getAttribute('y2')]).toEqual(['10', '95', '290', '95'])
    expect(container.querySelector('svg > title + line')).toBe(line)
  })
  it('line', () => {
    const { container, unmount } = render(<TrendLine points={POINTS} label="x" />)
    const poly = container.querySelector('svg > polyline.trend-line')
    expect(poly?.getAttribute('points')).toBe('10,90 150,50 290,10')
    expect(poly?.getAttribute('fill')).toBe('none')
    unmount()
    const one = render(<TrendLine points={[{ x: 150, y: 50 }]} label="x" />)
    expect(one.container.querySelector('polyline')).toBeNull()
  })
  it('dots', () => {
    const { container } = render(<TrendLine points={[{ x: 10, y: 63.3 }, { x: 290, y: 10 }]} label="x" />)
    const dots = Array.from(container.querySelectorAll('svg > circle.trend-dot'))
    expect(dots.map((c) => [c.getAttribute('cx'), c.getAttribute('cy'), c.getAttribute('r')])).toEqual([['10', '63.3', '3'], ['290', '10', '3']])
  })
})
