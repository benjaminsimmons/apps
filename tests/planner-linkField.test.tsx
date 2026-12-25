// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { checkCustom, FIELD_TYPES, safeLink } from '../src/planner/customFields.ts'
import { CustomFieldInput } from '../src/planner/CustomFieldInput.tsx'
import { searchFields } from '../src/planner/query.ts'
import type { CustomField, PlannerData } from '../src/planner/types.ts'
import { sampleData, sampleTask, T0 } from './planner-fixtures.ts'

const LINK: CustomField = { id: 'web', name: 'Website', type: 'link', updatedAt: T0.toISOString() }
const data = (): PlannerData => ({ ...sampleData([sampleTask('a', 'tasks')]), fields: [{ ...LINK }] })
const read = (text: string) => checkCustom(data(), undefined, { web: text }).web

describe('planner link fields', () => {
  it('type: Link is offered after Check box', () => {
    expect(FIELD_TYPES.map((t) => t.label)).toEqual(['Text', 'Number', 'Date', 'Drop-down', 'Check box', 'Link', 'Attachments'])
  })
  it('read: a web address is kept, https is added when left out, and blank takes it off', () => {
    expect(read(' https://example.com/a?b=1 ')).toBe('https://example.com/a?b=1')
    expect(read('example.com/page')).toBe('https://example.com/page')
    expect(read('http://intranet.local')).toBe('http://intranet.local')
    expect(read('localhost:3000')).toBe('https://localhost:3000')
    expect(read('example.com:8080/x')).toBe('https://example.com:8080/x')
    expect(read('')).toBeNull()
  })
  it('refused: anything that is not a web page address', () => {
    for (const bad of ['javascript:alert(1)', 'mailto:a@b.com', 'file:///etc/passwd', 'not a link', 'https://', 'x'.repeat(2001)]) {
      expect(() => read(bad), bad).toThrow('Website: write a web address, such as https://example.com.')
    }
  })
  it('safe: only http and https addresses become links, whatever the file holds', () => {
    expect(safeLink('https://example.com')).toBe('https://example.com/')
    expect(safeLink('javascript:alert(1)')).toBeNull()
    expect(safeLink(5)).toBeNull()
  })
  it('display: Task details has a box for the address and a link that opens it in a new tab', () => {
    render(<CustomFieldInput field={LINK} saved="https://example.com/x" typed={undefined} onChange={() => undefined} />)
    const box = screen.getByLabelText('Website') as HTMLInputElement
    expect([box.type, box.value]).toEqual(['url', 'https://example.com/x'])
    const link = screen.getByRole('link', { name: 'Open Website' })
    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual(['https://example.com/x', '_blank', 'noopener noreferrer'])
  })
  it('display-unsafe: a bad address from the file is shown as text, never as a link', () => {
    render(<CustomFieldInput field={LINK} saved="javascript:alert(1)" typed={undefined} onChange={() => undefined} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect((screen.getByLabelText('Website') as HTMLInputElement).value).toBe('javascript:alert(1)')
  })
  it('claude: a Claude link that opens a session in the Claude app is kept and shown as a link, opened in place', () => {
    expect(read('claude://claude.ai/code/session_01AbC')).toBe('claude://claude.ai/code/session_01AbC')
    expect(read('CLAUDE://resume?session=abc')).toBe('CLAUDE://resume?session=abc')
    expect(safeLink('claude://claude.ai/code/session_01AbC')).toBe('claude://claude.ai/code/session_01AbC')
    for (const bad of ['claude://', 'claude:', 'claude:nothing', 'claude://a b']) expect(() => read(bad), bad).toThrow('Website: write a web address, such as https://example.com.')
    render(<CustomFieldInput field={LINK} saved="claude://claude.ai/code/session_01AbC" typed={undefined} onChange={() => undefined} />)
    const link = screen.getByRole('link', { name: 'Open Website' })
    expect([link.getAttribute('href'), link.getAttribute('target')]).toEqual(['claude://claude.ai/code/session_01AbC', null])
  })
  it('search: a link field is searched as text', () => {
    expect(searchFields(data()).find((f) => f.key === 'custom:web')?.kind).toBe('text')
  })
})
