// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Icon } from '../src/shared/Icon.tsx'
import type { IconName } from '../src/shared/Icon.tsx'

const PATHS: Record<string, string[]> = {
  menu: ['M4 6h16M4 12h16M4 18h16'],
  close: ['M6 6l12 12M18 6L6 18'],
  sun: ['M8 12a4 4 0 1 0 8 0a4 4 0 1 0 -8 0', 'M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
  star: ['M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9z'],
  calendar: ['M3 5h18v16h-18z', 'M16 3v4M8 3v4M3 11h18'],
  list: ['M9 6h11M9 12h11M9 18h11M5 6h.01M5 12h.01M5 18h.01'],
  target: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0', 'M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0'],
  swap: ['M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7'],
  chart: ['M3 20h18M6 16v-5M11 16V6M16 16v-8'],
  settings: ['M4 7h9M17 7h3M4 17h3M11 17h9', 'M13 7a2 2 0 1 0 4 0a2 2 0 1 0 -4 0', 'M7 17a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  book: ['M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5V21h16'],
  info: ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0', 'M12 11v5M12 8h.01'],
  sparkle: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'],
  apps: ['M4 4h6v6h-6z', 'M14 4h6v6h-6z', 'M4 14h6v6h-6z', 'M14 14h6v6h-6z'],
  search: ['M4 11a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M20 20l-3.5-3.5'],
  repeat: ['M17 2l4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3'],
  'chevron-up': ['M6 15l6-6 6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  plane: ['M2 16l20-6-20-6 3 6-3 6z', 'M5 10h9'],
  bed: ['M3 18V6M3 14h18v4M21 14v-3a3 3 0 0 0-3-3h-7v6', 'M5 11a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  train: ['M6 3h12v13H6z', 'M6 10h12M9 19l-2 3M15 19l2 3M9 13h.01M15 13h.01'],
  car: ['M3 16v-4l2-5h14l2 5v4H3z', 'M3 12h18', 'M6 18a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0', 'M15 18a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0 -3 0'],
  ticket: ['M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z', 'M14 7v10'],
  pin: ['M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z', 'M10 10a2 2 0 1 0 4 0a2 2 0 1 0 -4 0'],
  plus: ['M12 5v14M5 12h14'],
  wand: ['M4 20L14 10', 'M17 3v4M15 5h4', 'M20 10v2M19 11h2'],
  inbox: ['M22 12h-6l-2 3h-4l-2-3H2', 'M5.5 5.1L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z'],
}

describe('Icon', () => {
  it('svg', () => {
    const { container } = render(<Icon name="menu" />)
    const svg = container.querySelector('svg')
    expect(svg).toBeTruthy()
    expect(svg?.getAttribute('class')).toBe('icon')
    expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24')
    expect(svg?.getAttribute('fill')).toBe('none')
    expect(svg?.getAttribute('stroke')).toBe('currentColor')
    expect(svg?.getAttribute('stroke-width')).toBe('2')
    expect(svg?.getAttribute('stroke-linecap')).toBe('round')
    expect(svg?.getAttribute('stroke-linejoin')).toBe('round')
    expect(svg?.getAttribute('aria-hidden')).toBe('true')
    expect(svg?.getAttribute('focusable')).toBe('false')
    expect(svg?.hasAttribute('width')).toBe(false)
    expect(svg?.querySelector('title')).toBeNull()
    const big = render(<Icon name="star" className="big" />).container.querySelector('svg')
    expect(big?.getAttribute('class')).toBe('icon big')
  })
  it('paths', () => {
    for (const name of Object.keys(PATHS)) {
      const { container } = render(<Icon name={name as IconName} />)
      const svg = container.querySelector('svg')
      expect(svg?.children.length, name).toBe(PATHS[name].length)
      expect(Array.from(svg?.querySelectorAll('path') ?? []).map((p) => p.getAttribute('d')), name).toEqual(PATHS[name])
    }
  })
})
