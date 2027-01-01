// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { APPS, Launcher } from '../src/home/Launcher.tsx'

describe('Launcher', () => {
  it('footer inside main', () => {
    const { container } = render(<Launcher />)
    expect(container.querySelector('main > footer:last-child > a[href="#/privacy"]')?.textContent).toBe('Privacy')
    expect(container.querySelector('main > footer:last-child > a[href="#/changes"]')?.textContent).toBe('What changed')
    expect(container.querySelector('main > footer:last-child > a[href="#/install"]')?.textContent).toBe('Install')
    expect(container.querySelector('main > footer')?.textContent).toBe('Privacy · What changed · Install')
    expect(container.querySelector('body > div > footer, :scope > footer')).toBeNull()
  })
  it('top-bar', () => {
    const { container } = render(<Launcher />)
    const header = container.querySelector('header.topbar')
    expect(header?.nextElementSibling?.tagName.toLowerCase()).toBe('main')
    expect(header?.children.length).toBe(1)
    const brand = header?.querySelector('a.brand')
    expect(brand?.textContent).toBe('Apps')
    expect(brand?.getAttribute('href')).toBe('#/')
  })
  it('apps', () => {
    expect(APPS).toEqual([{
      name: 'Planner',
      description: 'To-do lists, My Day, reminders and repeating tasks. Simple enough for everyday jobs; switch on extras for bigger plans.',
      href: '#/planner/my-day',
    }, {
      name: 'App Builder',
      description: 'For building software with AI agents, from the same tasks as Planner: start work, approve builds, plan sprints and release.',
      href: '#/builder',
    }, {
      name: 'Trip planner',
      description: 'Every booking for a trip in one place, day by day, with a countdown to when you go and a list of what is still to book.',
      href: '#/trip',
    }, {
      name: 'Menu planner',
      description: 'Your meals and what each one needs, a shopping list sorted by shop and aisle, a week put in order so food is eaten before its best-before date, and snacks and desserts to keep in the freezer.',
      href: '#/menu',
    }, {
      name: 'Exercise planner',
      description: 'A library of exercises, weekly plans built from them, the sets you do each day, and your progress over time. Comes with a gentle bodyweight plan to start from.',
      href: '#/exercise',
    }, {
      name: 'Retirement planner',
      description: 'Work out what you need to earn to retire when you want to, see what earning more or less would do, and save scenarios to compare.',
      href: '#/retirement',
    }])
  })
  it('heading', () => {
    const { container } = render(<Launcher />)
    expect(container.querySelector('main#main.page')).toBeTruthy()
    expect(container.querySelector('main#main')?.getAttribute('tabindex')).toBe('-1')
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeTruthy()
    expect(screen.getByText(/^Free apps that run in your browser/)).toBeTruthy()
  })
  it('cards', () => {
    const { container } = render(<Launcher />)
    expect(container.querySelectorAll('ul.app-cards li')).toHaveLength(6)
    expect(screen.getByRole('link', { name: 'Planner' }).getAttribute('href')).toBe('#/planner/my-day')
    expect(screen.getByText(APPS[0].description)).toBeTruthy()
    const install = (name: string) => screen.getByRole('link', { name: 'Install ' + name }).getAttribute('href')
    expect(APPS.map((a) => install(a.name))).toEqual(['planner', 'builder', 'trip', 'menu', 'exercise', 'retirement'].map((a) => window.location.origin + '/' + a + '/#/install'))
  })
  it('how', () => {
    render(<Launcher />)
    const h = screen.getByRole('heading', { level: 2, name: 'How these apps work' })
    const items = Array.from(h.nextElementSibling?.querySelectorAll('li') ?? []).map((li) => li.textContent)
    expect(items).toEqual([
      'Your data stays on this device, in a folder you pick, or in your own Google Drive.',
      'Each app can be installed on its own, to use like any other app, even offline: press Install on its card.',
      'AI features are optional and use your own Google Gemini key.',
    ])
  })
  it('footer', () => {
    const { container } = render(<Launcher />)
    expect(container.querySelector('footer a')?.getAttribute('href')).toBe('#/privacy')
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeTruthy()
  })
})
