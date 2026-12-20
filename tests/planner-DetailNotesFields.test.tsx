// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DetailNotesFields } from '../src/planner/DetailNotesFields.tsx'
import { startDraft } from '../src/planner/detailDraft.ts'
import { sampleTask } from './planner-fixtures.ts'

const draft = startDraft(sampleTask('t', 'shop', { notes: 'One\nTwo' }))
const change = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } })

describe('DetailNotesFields', () => {
  it('fields', () => {
    const set = vi.fn()
    const onFull = vi.fn()
    render(<DetailNotesFields draft={draft} set={set} show={() => true} onFull={onFull} />)
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).rows).toBe(3)
    change('Notes', 'Three')
    change('Done when', 'It works')
    expect(set.mock.calls.map((c) => c[0])).toEqual([{ notes: 'Three' }, { doneWhen: 'It works' }])
    fireEvent.click(screen.getByRole('button', { name: 'Open notes full screen' }))
    expect(onFull).toHaveBeenCalledTimes(1)
  })
})
