// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ForAiView } from '../src/planner/ForAiView.tsx'

describe('ForAiView: sprint reviews', () => {
  it('sprint-review ("Planner: a sprint review page for a Focus plan"): last, a Sprints section gives the address, releaseNote and carried, with no link', () => {
    const { container } = render(<ForAiView appUrl="https://example.test/apps/" />)
    const heading = screen.getByRole('heading', { level: 2, name: 'Sprints' })
    const para = heading.nextElementSibling
    expect(para?.tagName).toBe('P')
    const text = para?.textContent ?? ''
    for (const part of ['#/builder/sprints/<plan id>', '?tab=review', 'sprint true', 'releaseNote', 'at most 500 characters', 'carried', 'Only Planner writes carried; never write it yourself.', 'finished before Planner kept it']) expect(text).toContain(part)
    expect(para?.querySelector('a')).toBeNull()
    expect(para?.nextElementSibling).toBeNull()
    expect(container.querySelector('section')?.lastElementChild).toBe(para)
  })
})
