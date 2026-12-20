// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailWhenFields } from '../src/planner/DetailWhenFields.tsx'
import { startDraft } from '../src/planner/detailDraft.ts'
import { sampleData, sampleTask } from './planner-fixtures.ts'

const draft = startDraft(sampleTask('t', 'shop', { notes: 'One\nTwo' }))
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('DetailWhenFields', () => {
  it('fields: each change gives only its own field', () => {
    const set = vi.fn()
    render(<DetailWhenFields draft={draft} set={set} show={() => true} lists={sampleData().lists} />)
    change('List', 'tasks')
    change('Due date', '2027-03-04')
    change('Reminder', '2027-03-04T09:00')
    change('Repeat', 'weekly')
    expect(set.mock.calls.map((c) => c[0])).toEqual([{ listId: 'tasks' }, { due: '2027-03-04' }, { remind: '2027-03-04T09:00' }, { repeat: 'weekly' }])
  })
  it('layout: only the fields the layout shows are there', () => {
    render(<DetailWhenFields draft={draft} set={vi.fn()} show={(f) => f === 'due'} lists={sampleData().lists} />)
    expect(screen.getByLabelText('Due date')).toBeTruthy()
    expect(screen.queryByLabelText('List')).toBeNull()
    expect(screen.queryByLabelText('Repeat')).toBeNull()
  })
})
