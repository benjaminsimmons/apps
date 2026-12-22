// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ReceiptReview, type ReceiptReviewProps } from '../src/menu/ReceiptReview.tsx'

const props = (extra: Partial<ReceiptReviewProps> = {}): ReceiptReviewProps => ({
  shop: 'ALDI',
  rows: [{ name: 'Beef mince 500g', use: { kind: 'have', key: 'beef mince' } }, { name: 'Milk 2L', use: { kind: 'extra', aisle: 'other' } }],
  shops: ['ALDI', 'Coles'],
  toBuy: [{ key: 'beef mince', name: 'Beef mince' }, { key: 'broccoli', name: 'Broccoli' }],
  onSave: vi.fn(() => true), onBack: vi.fn(), ...extra,
})

describe('ReceiptReview', () => {
  it('heading', () => {
    render(<ReceiptReview {...props()} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Check what was read' })).toBeTruthy()
    expect(screen.getByText(/^Choose what to do with each line/).textContent).toContain('Nothing is saved until you press "Save these".')
  })
  it('shop', () => {
    const { container } = render(<ReceiptReview {...props()} />)
    const shop = screen.getByLabelText('Shop') as HTMLInputElement
    expect(shop.value).toBe('ALDI')
    expect(shop.getAttribute('list')).toBe('receipt-shops')
    expect(Array.from(container.querySelectorAll('#receipt-shops option')).map((o) => o.getAttribute('value'))).toEqual(['ALDI', 'Coles'])
  })
  it('rows', () => {
    const { container } = render(<ReceiptReview {...props()} />)
    expect(container.querySelectorAll('ol.receipt-rows > li')).toHaveLength(2)
    expect((screen.getByLabelText('Line 1') as HTMLInputElement).value).toBe('Beef mince 500g')
    const use = screen.getByLabelText('What to do with line 1') as HTMLSelectElement
    expect(Array.from(use.options).map((o) => o.textContent)).toEqual(['Tick off: Beef mince', 'Tick off: Broccoli', 'Save as a new extra item', 'Leave it out'])
    expect(use.value).toBe('have:beef mince')
    expect((screen.getByLabelText('What to do with line 2') as HTMLSelectElement).value).toBe('extra')
    expect(screen.queryByLabelText('Aisle for line 1')).toBeNull()
    expect((screen.getByLabelText('Aisle for line 2') as HTMLSelectElement).value).toBe('other')
  })
  it('save', async () => {
    const p = props()
    render(<ReceiptReview {...p} />)
    await userEvent.clear(screen.getByLabelText('Shop'))
    await userEvent.type(screen.getByLabelText('Shop'), 'IGA')
    await userEvent.selectOptions(screen.getByLabelText('What to do with line 1'), 'Tick off: Broccoli')
    await userEvent.clear(screen.getByLabelText('Line 2'))
    await userEvent.type(screen.getByLabelText('Line 2'), 'Milk')
    await userEvent.selectOptions(screen.getByLabelText('Aisle for line 2'), 'Dairy and eggs')
    await userEvent.click(screen.getByRole('button', { name: 'Save these' }))
    expect(p.onSave).toHaveBeenCalledWith([
      { name: 'Beef mince 500g', use: { kind: 'have', key: 'broccoli' } },
      { name: 'Milk', use: { kind: 'extra', aisle: 'dairy' } },
    ], 'IGA')
  })
  it('leave-out', async () => {
    const p = props()
    render(<ReceiptReview {...p} />)
    await userEvent.selectOptions(screen.getByLabelText('What to do with line 2'), 'Leave it out')
    expect(screen.queryByLabelText('Aisle for line 2')).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('What to do with line 1'), 'Save as a new extra item')
    expect((screen.getByLabelText('Aisle for line 1') as HTMLSelectElement).value).toBe('other')
    await userEvent.click(screen.getByRole('button', { name: 'Save these' }))
    expect(p.onSave).toHaveBeenCalledWith([
      { name: 'Beef mince 500g', use: { kind: 'extra', aisle: 'other' } },
      { name: 'Milk 2L', use: { kind: 'skip' } },
    ], 'ALDI')
  })
  it('back', async () => {
    const p = props()
    render(<ReceiptReview {...p} />)
    await userEvent.click(screen.getByRole('button', { name: 'Start again' }))
    expect(p.onBack).toHaveBeenCalledTimes(1)
    expect(p.onSave).not.toHaveBeenCalled()
  })
})
