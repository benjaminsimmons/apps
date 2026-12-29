// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HowItWorksView } from '../src/planner/HowItWorksView.tsx'

describe('HowItWorksView: the copy-merged line', () => {
  it('copy-merged: the paragraph on reading the file again says where Settings shows the last merge of Claude\'s copy', () => {
    render(<HowItWorksView />)
    expect(screen.getByText(/^While Planner is open it looks at the saved file again/).textContent).toBe(
      'While Planner is open it looks at the saved file again every minute and when you come back to the page, so a change made on another device, or by Claude, shows without reloading. Press Sync at the top to look straight away. Under "Claude\'s own copy", Settings says when Claude\'s copy was last merged in and how many changes it brought. They are saved to your file at once, so a minute later it says "no changes": nothing was lost.',
    )
  })
})
