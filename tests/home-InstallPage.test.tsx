// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { InstallPage } from '../src/home/InstallPage.tsx'

describe('InstallPage', () => {
  it('top-bar', () => {
    const { container } = render(<InstallPage />)
    const header = container.querySelector('header.topbar')
    expect(header?.nextElementSibling?.tagName.toLowerCase()).toBe('main')
    expect(header?.children.length).toBe(1)
    expect(header?.querySelector('a.brand')?.getAttribute('href')).toBe('#/')
    expect(container.querySelector('main#main.page')?.getAttribute('tabindex')).toBe('-1')
  })
  it('heading', () => {
    render(<InstallPage />)
    expect(screen.getByRole('heading', { level: 1, name: 'Install as an app' }).id).toBe('view-title')
    expect(screen.getByRole('link', { name: 'Back to all apps' }).getAttribute('href')).toBe('#/')
  })
  it('at an app\'s own address the page is about that app', () => {
    const { container } = render(<InstallPage app="menu" />)
    expect(screen.getByRole('heading', { level: 1, name: 'Install Menu planner' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Back to Menu planner' }).getAttribute('href')).toBe('#/menu')
    expect(container.textContent).toContain('on this page to install Menu planner.')
  })
  it('sections', () => {
    const { container } = render(<InstallPage />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Each app installs on its own', 'Chrome or Edge on a computer', 'Android phone', 'iPhone or iPad', 'Safari on a Mac', 'Firefox', 'Updates',
    ])
    const text = container.textContent ?? ''
    for (const phrase of ['Add to Home Screen', 'Install page as app', 'Add to Dock', '(test)', 'press Reload']) expect(text).toContain(phrase)
  })
  it('plain', () => {
    const { container } = render(<InstallPage />)
    expect(container.querySelectorAll('img, script, iframe')).toHaveLength(0)
  })
})
