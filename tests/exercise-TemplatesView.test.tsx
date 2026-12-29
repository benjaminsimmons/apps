// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TemplatesView } from '../src/exercise/TemplatesView.tsx'
import { BODYWEIGHT_OVER_50 } from '../src/exercise/starter.ts'
import { TEMPLATES } from '../src/exercise/templateList.ts'
import type { Template } from '../src/exercise/types.ts'

const other: Template = { ...BODYWEIGHT_OVER_50, id: 'other', name: 'Other plan', description: 'Made up.' }

describe('TemplatesView', () => {
  it('heading', () => {
    render(<TemplatesView templates={TEMPLATES} onUse={vi.fn()} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Templates' }).id).toBe('view-title')
    expect(screen.getByText(/^Ready-made plans to copy\./).className).toBe('subtitle')
  })
  it('caution', () => {
    const { container } = render(<TemplatesView templates={TEMPLATES} onUse={vi.fn()} />)
    expect(container.querySelector('p.subtitle + p.caution')?.textContent).toBe('Check with your doctor before starting a new exercise routine. This app gives no medical advice.')
  })
  it('list', () => {
    const { container } = render(<TemplatesView templates={[BODYWEIGHT_OVER_50, other]} onUse={vi.fn()} />)
    const items = Array.from(container.querySelectorAll('p.caution + ul.template-list > li'))
    expect(items.map((li) => li.querySelector('h2')?.textContent)).toEqual(['Bodyweight strength, over 50', 'Other plan'])
    expect(items[0].querySelector('h2')?.id).toBe('template-bodyweight-over-50')
    expect(items[0].querySelector('h2 + p')?.textContent).toBe('Who it is for: ' + BODYWEIGHT_OVER_50.whoFor)
    expect(items[0].querySelector('.template-who + p')?.textContent).toBe(BODYWEIGHT_OVER_50.description)
    expect(items[0].querySelector('.caution')).toBeNull()
    expect(items[0].querySelector('p.template-facts')?.textContent).toBe('7 exercises, 3 days a week')
    const buttons = screen.getAllByRole('button', { name: 'Use this template' })
    expect(buttons.map((b) => b.getAttribute('aria-describedby'))).toEqual(['template-bodyweight-over-50', 'template-other'])
    expect(buttons[0].getAttribute('type')).toBe('button')
  })
  it('use', async () => {
    const onUse = vi.fn()
    render(<TemplatesView templates={[BODYWEIGHT_OVER_50, other]} onUse={onUse} />)
    await userEvent.click(screen.getAllByRole('button', { name: 'Use this template' })[1])
    expect(onUse).toHaveBeenCalledWith(other)
  })
  it('own-caution', () => {
    const { container } = render(<TemplatesView templates={[{ ...other, caution: 'Ask first.' }]} onUse={vi.fn()} />)
    expect(container.querySelector('li .caution')?.textContent).toBe('Ask first.')
  })
})
