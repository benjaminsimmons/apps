// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MENU_HOW_SECTIONS, MenuHowItWorksView } from '../src/menu/MenuHowItWorksView.tsx'

describe('MenuHowItWorksView', () => {
  it('heading', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How Menu planner works' }).id).toBe('view-title')
  })
  it('content', () => {
    expect(MENU_HOW_SECTIONS).toEqual(['Where your meals are kept', 'How the weeks follow on', 'Listening for dates', 'How the week is put in order', 'Meals for each season', 'What is in the freezer', 'Food preferences', 'What needs the internet', 'The AI helper', 'Backups'])
    const { container } = render(<MenuHowItWorksView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(MENU_HOW_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(27)
    expect(screen.getByText(/^The folder is remembered, so you choose it once/)).toBeTruthy()
    expect(screen.getByText(/^"Scan a receipt" reads the pasted text with the app's own code/).textContent).toContain('"Read the text with Gemini" sends only the receipt\'s text and the names of your shops')
    expect(screen.getByText(/^"Pick a varied week" is worked out by the app itself, with no Gemini/).textContent).toContain('the same meals always give the same choice')
    expect(screen.getByText(/press "Reconnect Google Drive"/)).toBeTruthy()
    expect(screen.getByText(/To suggest meals, what you write, the names of your meals and your shops, the season, which meals you plan each day and your food preferences are sent, only when you press "Ask Gemini"/)).toBeTruthy()
    expect(screen.getByText(/^The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive\.$/)).toBeTruthy()
    expect(screen.getByText(/^Your food preferences are kept with your meals\./).textContent).toContain("The Preferences box, in your own words, is only passed to Gemini")
    expect(screen.getByText(/they have stopped sharing, so the app takes their access to your file away too; Google Drive saying it is too busy does not count\./)).toBeTruthy()
    expect(screen.getByText("Menu planner keeps its own file, separate from the other apps', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-menu-planner.json.")).toBeTruthy()
  })
  it('plain-words', () => {
    const { container } = render(<MenuHowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
  it('ask-ai', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByText(/^The "Ask an AI" panel on Import and export asks Gemini only when you press/)).toBeTruthy()
  })
  it('food-prefs', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByText(/^Your food preferences are kept with your meals\./).textContent).toContain('always check the ingredients yourself for allergies.')
    expect(screen.getByText(/To write a recipe, the meal's name, its ingredients, how many it serves, how long it takes and your food preferences are sent, only when you press "Write with Gemini"/)).toBeTruthy()
  })
  it('nutrition', () => {
    render(<MenuHowItWorksView />)
    const paragraph = screen.getByText(/name, ingredients, recipe and how many it serves are sent, only when you press "Estimate with Gemini"/)
    expect(paragraph.textContent).toContain('nothing is saved until you press "Save nutrition"')
    expect(paragraph.closest('section')?.querySelector('h2')?.textContent).toBe('The AI helper')
  })
  it('bulk', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByText(/^"Change meals in bulk" sends your request, your food preferences/).textContent).toContain('nothing changes until you press "Make these changes".')
  })
  it('answers', () => {
    render(<MenuHowItWorksView />)
    expect(screen.getByText(/^A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data/)).toBeTruthy()
  })
  it('inactive', () => {
    render(<MenuHowItWorksView />)
    const text = 'An inactive meal stays in your data file, with its ingredients and recipe, and reaches your other devices like any change, but "Pick meals" and "Pick a varied week" leave it out, and making it inactive takes it out of this week and the ones after it. When you ask Gemini to suggest meals, only your active meals are named as the meals you have, and the inactive ones are named as meals not to suggest. "Change meals in bulk" and "Ask an AI" still include every meal.'
    const paragraph = screen.getByText(text)
    expect(paragraph.closest('section')?.querySelector('h2')?.textContent).toBe('How the week is put in order')
    expect(paragraph.nextElementSibling, 'the last paragraph of its section').toBeNull()
    expect(paragraph.previousElementSibling?.textContent).toMatch(/^"Pick a varied week" is worked out by the app itself/)
  })
  it('takeaways', () => {
    render(<MenuHowItWorksView />)
    const text = '"Takeaways nearby" asks Gemini only when you press "Ask Gemini", sending where you are, what you feel like and your food preferences, and nothing about your meals. "Use my location" asks your browser where this device is, only when you press it, and puts it in the box as two numbers, latitude and longitude, that you can see and change before anything is sent. The app keeps neither the place nor the answer. Gemini looks the places up with live Google Search, working out the suburb first when the box holds a latitude and longitude, and the page lists the pages and searches it used under "Google sources". If your key cannot use live search, the page says so and points you to "Search on Google Maps". "Search on Google Maps" and each "Look up" link open Google Maps with the place in the web address, so Google sees it when that page opens.'
    const paragraph = screen.getByText(text)
    expect(paragraph.closest('section')?.querySelector('h2')?.textContent).toBe('The AI helper')
    expect(paragraph.previousElementSibling?.textContent).toMatch(/^"Scan a receipt" reads the pasted text/)
  })
  it('maps-internet', () => {
    render(<MenuHowItWorksView />)
    const paragraph = screen.getByText(/^Only opening Menu planner for the first time/)
    expect(paragraph.textContent).toContain('the AI helper, and the Google Maps links on "Takeaways nearby". Everything else works offline: with a folder or Google Drive too, each device keeps its own copy, opens from it, saves to it first and syncs by itself when it can.')
    expect(paragraph.closest('section')?.querySelector('h2')?.textContent).toBe('What needs the internet')
  })
})
