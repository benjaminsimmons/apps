// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailPlanFields } from '../src/planner/DetailPlanFields.tsx'
import { startDraft } from '../src/planner/detailDraft.ts'
import { sampleTask } from './planner-fixtures.ts'

const draft = startDraft(sampleTask('t', 'shop', { notes: 'One\nTwo' }))
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })
const plan = (id: string, finished: boolean) => ({ id, name: id, goal: '', start: '2027-03-01', end: '2027-03-14', finished, updatedAt: '2027-03-01T00:00:00.000Z' })

describe('DetailPlanFields', () => {
  it('fields: a finished plan is not offered', () => {
    const set = vi.fn()
    render(<DetailPlanFields draft={draft} set={set} show={() => true} plans={[plan('Spring', false), plan('Old', true)]} />)
    expect(Array.from((screen.getByLabelText('Focus plan') as HTMLSelectElement).options).map((o) => o.text)).toEqual(['Not in a Focus plan', 'Spring'])
    change('Priority', 'high')
    change('Focus plan', 'Spring')
    change('Size', 'M')
    change('Tokens (estimate)', '50k')
    change('Tokens (actual)', '60k')
    expect(set.mock.calls.map((c) => c[0])).toEqual([{ priority: 'high' }, { focusId: 'Spring' }, { estimate: 'M' }, { tokens: '50k' }, { tokensActual: '60k' }])
  })
})
