import { describe, expect, it } from 'vitest'
import { addField, checkCustom, valueText } from '../src/planner/customFields.ts'
import { searchFields } from '../src/planner/query.ts'
import type { CustomField } from '../src/planner/types.ts'
import { sampleData, T0, T1 } from './planner-fixtures.ts'

const field: CustomField = { id: 'f1', name: 'Files', type: 'attachment', updatedAt: T0.toISOString() }

describe('planner attachment fields', () => {
  it('add: an Attachments field can be made', () => {
    expect(addField(sampleData(), 'Files', 'attachment', [], 'f1', T1).fields?.[0].type).toBe('attachment')
  })
  it('value: keeps the folder link or path as given, blank takes it off, and a very long one is refused', () => {
    const d = { ...sampleData(), fields: [field] }
    expect(checkCustom(d, undefined, { f1: ' https://drive.google.com/drive/folders/d1 ' })).toEqual({ f1: 'https://drive.google.com/drive/folders/d1' })
    expect(checkCustom(d, undefined, { f1: 'Home/Planner attachments/Gate [t1]' })).toEqual({ f1: 'Home/Planner attachments/Gate [t1]' })
    expect(checkCustom(d, { f1: 'x' }, { f1: '' })).toEqual({ f1: null })
    expect(() => checkCustom(d, undefined, { f1: 'x'.repeat(2001) })).toThrow('Files: that folder address is too long.')
    expect(valueText(field, 'Home/x')).toBe('Home/x')
  })
  it('search: searched as text', () => {
    expect(searchFields({ ...sampleData(), fields: [field] }).find((f) => f.label === 'Files')?.kind).toBe('text')
  })
})
