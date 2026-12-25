// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ListTools } from '../src/planner/ListTools.tsx'

const list = { id: 'shop', name: 'Shopping', areaId: null, updatedAt: '2027-03-01T00:00:00.000Z' }

// "Filters should be included in the expandable and collapsible list option to save space on screen"
describe('ListTools: the filters inside List options', () => {
  it('filters-inside: what it is given shows first inside the closed List options, straight after its summary and before the rename form', () => {
    const { container } = render(
      <ListTools list={list} onRename={() => true} onDelete={() => undefined}>
        <div className="list-filters">Filters here</div>
      </ListTools>,
    )
    const details = container.querySelector('details.list-tools')
    expect(Array.from(details?.children ?? []).slice(0, 3).map((e) => e.tagName + '.' + e.className)).toEqual(['SUMMARY.', 'DIV.list-filters', 'FORM.list-rename'])
    expect(details?.querySelector(':scope > summary')?.textContent).toBe('List options')
    expect(details?.querySelector(':scope > div.list-filters')?.textContent).toBe('Filters here')
    expect(details?.hasAttribute('open')).toBe(false)
  })
  it('filters-inside: without it, the rename form follows the summary as before', () => {
    const { container } = render(<ListTools list={list} onRename={() => true} onDelete={() => undefined} />)
    expect(container.querySelector('details.list-tools > summary + form.list-rename')).not.toBeNull()
  })
})
