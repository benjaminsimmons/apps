// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { PlansView, type PlansViewProps } from '../src/exercise/PlansView.tsx'
import { samplePlan, walkingPlan } from './exercise-fixtures.ts'

const props = (extra: Partial<PlansViewProps> = {}): PlansViewProps => ({ plans: [samplePlan(), walkingPlan()], onAdd: vi.fn((): boolean => true), ...extra })

describe('PlansView', () => {
  it('heading', () => {
    render(<PlansView {...props()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Plans' }).id).toBe('view-title')
    expect(screen.getByText('A plan is a week of exercises. Plans in use show on the Today page.').className).toBe('subtitle')
  })
  it('add', async () => {
    const p = props()
    const { container, unmount } = render(<PlansView {...p} />)
    expect(container.querySelector('form.add-plan .field.grow #new-plan')).toBeTruthy()
    const box = screen.getByLabelText('New plan') as HTMLInputElement
    await userEvent.type(box, 'Mornings')
    await userEvent.click(screen.getByRole('button', { name: 'Make plan' }))
    expect(p.onAdd).toHaveBeenCalledWith('Mornings')
    expect(box.value).toBe('')
    unmount()
    render(<PlansView {...props({ onAdd: vi.fn((): boolean => false) })} />)
    await userEvent.type(screen.getByLabelText('New plan'), 'Mornings{Enter}')
    expect((screen.getByLabelText('New plan') as HTMLInputElement).value).toBe('Mornings')
  })
  it('empty', () => {
    const { container } = render(<PlansView {...props({ plans: [] })} />)
    const link = screen.getByRole('link', { name: 'start from a template' })
    expect(link.getAttribute('href')).toBe('#/exercise/templates')
    expect(link.parentElement?.className).toBe('empty')
    expect(link.parentElement?.textContent).toBe('No plans yet. Make one above, or start from a template.')
    expect(container.querySelector('ul')).toBeNull()
  })
  it('list', () => {
    const { container } = render(<PlansView {...props({ plans: [samplePlan({ id: 'a b' }), walkingPlan()] })} />)
    const links = Array.from(container.querySelectorAll('ul.plan-list > li > a'))
    expect(links.map((a) => a.querySelector('.name')?.textContent)).toEqual(['Gentle start', 'Walking'])
    expect(links.map((a) => a.querySelector('.in-use')?.textContent ?? null)).toEqual(['In use', null])
    expect(links.map((a) => a.querySelector('.count')?.textContent)).toEqual(['3 days a week', '1 day a week'])
    expect(links.map((a) => a.getAttribute('href'))).toEqual(['#/exercise/plans/a%20b', '#/exercise/plans/plan2'])
  })
  it('children', () => {
    const { container } = render(<PlansView {...props()}><p id="extra">Extra</p></PlansView>)
    expect(container.querySelector('section > :last-child')?.id).toBe('extra')
    expect(container.querySelector('ul.plan-list + #extra')).toBeTruthy()
  })
})
