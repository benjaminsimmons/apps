// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PrivacyPage } from '../src/home/PrivacyPage.tsx'

describe('PrivacyPage', () => {
  it('top-bar', () => {
    const { container } = render(<PrivacyPage />)
    const header = container.querySelector('header.topbar')
    expect(header?.nextElementSibling?.tagName.toLowerCase()).toBe('main')
    expect(header?.children.length).toBe(1)
    const brand = header?.querySelector('a.brand')
    expect(brand?.textContent).toBe('Apps')
    expect(brand?.getAttribute('href')).toBe('#/')
  })
  it('heading', () => {
    const { container } = render(<PrivacyPage />)
    expect(container.querySelector('main#main.page')).toBeTruthy()
    expect(container.querySelector('main#main')?.getAttribute('tabindex')).toBe('-1')
    expect(screen.getByRole('heading', { level: 1, name: 'Privacy' }).id).toBe('view-title')
    expect(screen.getByRole('link', { name: 'Back to all apps' }).getAttribute('href')).toBe('#/')
  })
  it('sections', () => {
    const { container } = render(<PrivacyPage />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'What we collect', 'Where your data is', 'Google', 'Claude', 'Removing your data',
    ])
    const text = container.textContent ?? ''
    for (const phrase of ['no accounts', 'Google Drive', 'Anthropic', 'hidden settings file', 'Planner sends the task you ask about: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps, and, if you tick "Use the whole list", the names and steps of the other tasks still to do in that list.', 'On Change in bulk, Planner sends your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders.', 'Trip planner sends the email you paste.', 'When you save a key you can untick "Keep the key after this visit": it is then used only until you close or reload the page or go to another app, and saved in neither place.', 'Each request and its answer are also kept in this browser, with their token counts, on the AI usage page linked at the foot of every page. That log is never sent anywhere, and "Clear the log" removes it.',
      "the names of your meals, freezer snacks, shops and the food in the week you chose", 'the plan you ask it to change', 'Chrome sends the sound to Google',
      'planner.json, trip.json, menu.json, exercise.json and retirement.json (budget.json if you used it as Budget planner)', '.unreadable.json', 'holding only what you ticked for them. Google Drive shares that one file with them as Viewer', 'Stop sharing', 'you@gmail.com-menu-planner.json', 'sharing.json', 'Remove key', 'Delete hidden app data', 'stops the app reading their file', 'your app takes their access to your file away by itself', 'puts it back in Drive the next time it opens the apps']) expect(text).toContain(phrase)
  })
  it('no-trackers', () => {
    const { container } = render(<PrivacyPage />)
    expect(container.querySelectorAll('img, script, iframe')).toHaveLength(0)
  })
  it('ask-ai', () => {
    render(<PrivacyPage />)
    expect(screen.getByText(/^In Trip planner, Menu planner and Exercise planner, the "Ask an AI" panel on Import and export sends a request to Google only when you press/)).toBeTruthy()
    expect(screen.getByText(/^"Open in Claude" in the "Ask an AI" panel opens claude\.ai/)).toBeTruthy()
  })
  it('takeaways', () => {
    render(<PrivacyPage />)
    const paragraph = screen.getByText(/^If you add a Gemini key, an app sends a request to Google only when you press one of its Gemini buttons\./)
    expect(paragraph.textContent).toContain("to estimate a meal's nutrition it sends that meal's ingredients, recipe and how many it feeds")
    expect(paragraph.textContent).toContain('and when you change meals in bulk it sends every meal with its ingredients and recipe. To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences, and Gemini searches Google with them to find real places. Exercise planner sends')
  })
})
