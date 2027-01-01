// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MENU_GUIDE_SECTIONS, MenuGuideView } from '../src/menu/MenuGuideView.tsx'

describe('MenuGuideView', () => {
  it('heading', () => {
    render(<MenuGuideView />)
    expect(screen.getByRole('heading', { level: 1, name: 'Menu planner user guide' }).id).toBe('view-title')
    expect(screen.getByText(/^Menu planner keeps your meals and what each one needs/)).toBeTruthy()
  })
  it('content', () => {
    expect(MENU_GUIDE_SECTIONS).toEqual(['Adding meals', 'Picking the week', 'Planning several weeks ahead', 'Breakfasts and lunches', 'Meals for each season', 'Shopping', 'Best-before dates', 'The week in order', 'Snacks and desserts for the freezer', 'Takeaways nearby',
      'Gemini, if you want it', 'Sharing with someone', 'Backups and moving to another device', 'More room on a computer'])
    const { container } = render(<MenuGuideView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(MENU_GUIDE_SECTIONS)
    expect(container.querySelectorAll('section > p')).toHaveLength(66)
    expect(screen.getByText('Press "Copy list" to paste the list into a note or a message.')).toBeTruthy()
    expect(screen.getByText(/^"Shopping list" lists everything the picked meals and any planned freezer batches need/)).toBeTruthy()
    expect(screen.getByText(/^After shopping, open "Best-before dates", press "Speak the dates"/)).toBeTruthy()
    expect(screen.getByText(/^Press "Earlier" or "Later" to move a meal yourself\./)).toBeTruthy()
    expect(screen.getByText(/^With your own Gemini key in Settings, open "Suggest meals with Gemini"/).textContent).toContain('What you write, the names of your meals and shops, the season, which meals you plan each day and your food preferences are sent to Google.')
    expect(screen.getByText(/^To have the same meals on your phone and your computer, choose "Use Google Drive"/).textContent).toContain('press Open the folder')
    expect(screen.getByText(/^Changes pass between you within two minutes/).textContent).toContain('They can never change your file in Drive, only their own.')
    expect(screen.getByText(/^If you shared Menu planner before you could choose/)).toBeTruthy()
    expect(screen.getByText(/^The foot of every page shows the app's version/)).toBeTruthy()
    expect(screen.getByText(/^Press the star beside a meal on the Meals page to make it a favourite/).textContent).toContain('Tick "Only favourites" to see just those.')
    expect(screen.getByText(/^After shopping, open "Scan a receipt" and paste the receipt's text\./).textContent).toContain('then press "Save these". Each line you tick off leaves the list, and each new one is saved as an extra item at the receipt\'s shop.')
    expect(screen.getByText(/^The Shop box offers your shops, narrowing to the ones that match as you type/).textContent).toContain('Renaming a shop changes it on every ingredient and extra item that uses it')
    expect(screen.getByText(/^Press "Pick a varied week" to fill the empty places for you/).textContent).toContain('Untick any you do not want and tick others in their place.')
    expect(screen.getByText(/^Open "Import and export" and press "Download backup"/).textContent).toContain('Your food preferences, extra items, freezer snacks, saved weeks, list of shops and which meals you plan each day in the file come back too.')
    expect(screen.getByText(/^On a computer, press "Hide menu" at the top of the menu/).textContent).toContain('The app remembers which you chose in this browser.')
  })
  it('list-items', () => {
    const { container } = render(<MenuGuideView />)
    const tags = new Set(Array.from(container.querySelectorAll('section *')).map((e) => e.tagName))
    expect([...tags].sort()).toEqual(['H1', 'H2', 'P'])
  })
  it('ask-ai', () => {
    render(<MenuGuideView />)
    expect(screen.getByText(/^At the top of "Import and export", "Ask an AI" helps another AI work with your meals\./)).toBeTruthy()
  })
  it('nutrition', () => {
    render(<MenuGuideView />)
    const text = screen.getByText(/^To keep a meal's calories, protein, carbs and fibre/).textContent
    for (const part of ['"Estimate with Gemini"', 'for one serving', 'do not change when you change the ingredients']) expect(text).toContain(part)
  })
  it('recipe', () => {
    render(<MenuGuideView />)
    expect(screen.getByText(/^At the top of the meal's page, "Recipe" shows how to make the meal\./).textContent).toContain('press "Write with Gemini" in the recipe box')
    expect(screen.getByText(/^At the top of the meal's page, "Recipe" shows how to make the meal\./).textContent).toContain('are listed under "Add these ingredients", all ticked')
    expect(screen.getByText(/^Under "Food preferences" in Settings, write the foods you don't eat/).textContent).toContain('marked "Clashes with" on the Meals page and on its own page.')
    expect(screen.getByText(/^Under "Food preferences" in Settings, write the foods you don't eat/).textContent).toContain('In the Preferences box, say in your own words what you like')
  })
  it('shopping-edit and bulk', () => {
    render(<MenuGuideView />)
    expect(screen.getByText(/^Tick anything you have bought or already have at home/)).toBeTruthy()
    expect(screen.getByText(/^"Extra items" in the menu keeps the things you add this way\./)).toBeTruthy()
    expect(screen.getByText(/^"Change meals in bulk" in the menu takes a change across all your meals/).textContent).toContain('and "Undo" to put them all back.')
  })
  it('answers', () => {
    render(<MenuGuideView />)
    expect(screen.getByText(/^When Gemini answers in "Ask an AI", its answer opens rather than filling the page\./).textContent).toContain('"Save this page" keeps it under "Saved pages"')
  })
  it('select-meals', () => {
    const { container } = render(<MenuGuideView />)
    const text = 'To tidy up several meals at once, press "Select meals" on the Meals page and tick them, or press "Select all". Then press "Make inactive", "Make active" or "Delete"; deleting asks you to confirm first. An inactive meal stays saved with its ingredients and recipe, but it is taken out of this week and the ones after it, and left out of "Pick meals", "Pick a varied week" and Gemini\'s meal ideas until you make it active again. Once any meal is inactive, choose "Active meals", "Inactive meals" or "All meals" under "Show" to see them.'
    const paragraph = screen.getByText(text)
    const adding = Array.from(container.querySelectorAll('h2')).find((h) => h.textContent === 'Adding meals')
    let last: Element | null = adding ?? null
    while (last?.nextElementSibling !== null && last?.nextElementSibling?.tagName === 'P') last = last.nextElementSibling
    expect(last, 'the last paragraph of "Adding meals"').toBe(paragraph)
    expect(paragraph.previousElementSibling?.textContent).toMatch(/^At the top of the meal's page, "Recipe"/)
  })
  it('takeaways', () => {
    const { container } = render(<MenuGuideView />)
    const first = 'Open "Takeaways nearby" in the menu and type where you are, such as a suburb, town or street. Or press "Use my location" to have your browser fill it in; it asks you first. Under "What do you feel like?", write what you fancy, such as "cheap Thai" or "somewhere quiet for a family dinner", or leave it empty. Press "Search on Google Maps" to see places on the map; this needs no Gemini key.'
    const second = 'With your own Gemini key in Settings, press "Ask Gemini" to have it search Google for up to 8 restaurants and takeaway shops near you, each with its food, address, a line on why it suits you and a link to look it up on Google Maps. Under "Google sources" are the pages Gemini used and what it searched for, so you can check them. Gemini is told your food preferences and allergies, but Google can be out of date, so check each place on the map before you go or order, and ask the place about allergies yourself. Most free Gemini keys do not include live Google search; when Google refuses, the page says so with Google\'s reason, and you can use "Search on Google Maps" instead. Where you are, what you feel like and your food preferences are sent to Google; nothing is saved.'
    const heading = Array.from(container.querySelectorAll('h2')).find((h) => h.textContent === 'Takeaways nearby')
    expect(heading?.nextElementSibling).toBe(screen.getByText(first))
    expect(screen.getByText(first).nextElementSibling).toBe(screen.getByText(second))
    expect(screen.getByText(second).nextElementSibling?.tagName).toBe('H2')
    expect(screen.getByText(/^Under "Food preferences" in Settings, write the foods you don't eat/).textContent).toContain('Gemini is told these when it suggests meals or places to eat, or writes a recipe')
  })
})
