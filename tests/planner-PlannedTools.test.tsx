// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { PlannedTools, usePlannedChoice } from '../src/planner/PlannedTools.tsx'

function Page({ extras = true }: { extras?: boolean }) {
  const [choice, setChoice] = usePlannedChoice()
  return <><PlannedTools choice={choice} onChoice={setChoice} today="2026-12-20" extras={extras} /><p data-testid="now">{choice.show + ' ' + choice.by}</p></>
}
const now = () => screen.getByTestId('now').textContent
const options = (label: string) => Array.from((screen.getByLabelText(label) as HTMLSelectElement).options).map((o) => o.textContent)

describe('PlannedTools', () => {
  beforeEach(() => { localStorage.clear() })
  it('choices', async () => {
    const { container } = render(<Page />)
    expect(container.querySelectorAll('div.planned-tools > div.field > label + select')).toHaveLength(2)
    expect(options('Show')).toEqual(['All planned', 'Overdue', 'Today (Sunday)', 'Tomorrow (Monday)', 'This week (20-26 Dec)', 'Later'])
    expect(options('Group by')).toEqual(['Nothing', 'List', 'Focus plan'])
    expect(now()).toBe('all none')
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'overdue')
    await userEvent.selectOptions(screen.getByLabelText('Group by'), 'plan')
    expect(now()).toBe('overdue plan')
  })
  it('remembered', async () => {
    const first = render(<Page />)
    await userEvent.selectOptions(screen.getByLabelText('Show'), 'week')
    await userEvent.selectOptions(screen.getByLabelText('Group by'), 'list')
    first.unmount()
    const second = render(<Page />)
    expect(now()).toBe('week list')
    second.unmount()
    localStorage.setItem('planner-planned', 'odd thing')
    render(<Page />)
    expect(now()).toBe('all none')
  })
  it('no-extras', () => {
    localStorage.setItem('planner-planned', 'all plan')
    render(<Page extras={false} />)
    expect(options('Group by')).toEqual(['Nothing', 'List'])
    expect((screen.getByLabelText('Group by') as HTMLSelectElement).value).toBe('none')
  })
})
