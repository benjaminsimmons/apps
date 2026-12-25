# menu MenuGuideView.tsx

**File:** `src/menu/MenuGuideView.tsx`
**Tests:** `tests/menu-MenuGuideView.test.tsx`
**Depends on:** none

## Purpose
The Menu planner's user guide, in plain words for someone using it for the first time.

## Interface
```ts
import type { JSX } from 'react'

export const MENU_GUIDE_SECTIONS: string[]

export function MenuGuideView(): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Menu planner user guide` and a `<p>` reading `Menu planner keeps your meals and what each one needs, makes the week's shopping list sorted by shop and aisle, and puts the week in order so food is eaten before its best-before date. It is free, needs no account, and works without the internet.`
- **content**: the text is exactly this, in `GUIDE` (an array of `{ heading: string; paragraphs: string[] }`, not exported). The page renders each section as an `<h2>` followed by one `<p>` per paragraph. `MENU_GUIDE_SECTIONS` is `GUIDE.map((s) => s.heading)`.
  Adding meals:
    - Open "Meals" in the menu, type the meal's name, such as "Spaghetti bolognese", and press "Add meal".
    - On the meal's page, add each ingredient: what it is, how much, the shop you buy it at (such as ALDI or Coles) and its aisle (such as Meat, Fruit and veg or Frozen). Press "Add ingredient" after each one.
    - To change an ingredient, press "Change" beside it. To rename or delete the meal, open "Meal options" at the bottom.
    - At the top of the meal's page, "Recipe" shows how to make the meal. Press "Add a recipe" or "Change recipe" to type or paste it in, then "Save recipe". With your own Gemini key in Settings, press "Write with Gemini" in the recipe box to have it written from the meal, its ingredients and your food preferences. The method goes in the box, and any ingredients it uses that the meal does not have yet are listed under "Add these ingredients", all ticked. Untick any you don't want, check the method, then press "Save recipe" to save it and add the ticked ingredients.
  Picking the week:
    - Open "Pick meals" and tick seven meals. They are not tied to days yet.
    - Press the star beside a meal on the Meals page to make it a favourite, and again to undo it. Favourites come first in the meal list and under "Pick meals", where they are marked "Favourite". Tick "Only favourites" to see just those.
    - When the week is over, open "Start a new week" on the same page, pick its first day and press "Start new week". This clears the picked meals and the dates.
  Shopping:
    - "Shopping list" lists everything the picked meals need, sorted by shop, then by aisle within each shop. The same ingredient from two meals is on one line, with both amounts.
    - Press "Copy list" to paste the list into a note or a message.
    - Press "Have it" beside anything already at home: it moves to "Already at home" at the bottom, and "Put back" returns it. To add something no meal needs, such as milk or toilet paper, type it under "Add an item", choose its shop and aisle, and press "Add to list". Things you have added before are suggested as you type, with their shop and aisle. "Remove" takes one off this week's list. A new week starts with a fresh list.
    - "Extra items" in the menu keeps the things you add this way. There you can add, rename, change the shop or aisle of, or delete each one.
  Best-before dates:
    - After shopping, open "Best-before dates", press "Speak the dates", open the fridge and read out each food and its date, such as "mince meat 1st Jan, chicken 2nd Jan".
    - If your browser cannot listen, type the same words into the box and press "Read the dates". Dates can be said as 1st Jan, 1 January, 2/1, today, tomorrow or a day of the week.
    - Each food is matched to this week's ingredients. If the app is not sure which one you meant, it asks you to choose. You can also set or correct any date by hand in the list at the bottom.
  The week in order:
    - "This week" puts the meals on days so the food that goes off soonest is eaten first. A meal whose food would be past its date by its day is marked "Past its best-before by then".
    - Press "Earlier" or "Later" to move a meal yourself. Press "Sort by best-before dates" to put them back in date order.
  Takeaways nearby:
    - (see takeaways)
  Gemini, if you want it:
    - With your own Gemini key in Settings, open "Suggest meals with Gemini" on the Meals page, write what you would like, such as "quick dinners with chicken", and press "Ask Gemini". What you write, the names of your meals and shops, and your food preferences are sent to Google. Check each meal and its ingredients, then press "Add" to put it in your meals. You can change it afterwards like any other meal.
    - Under "Food preferences" in Settings, write the foods you don't eat and any allergies, with a comma between each, and choose how simple recipes should be. In the Preferences box, say in your own words what you like, such as "low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg". Then press "Save preferences". Gemini is told these when it suggests meals or places to eat, or writes a recipe, and a meal that clashes with them is marked "Clashes with" on the Meals page and on its own page.
    - "Change meals in bulk" in the menu takes a change across all your meals in plain words, such as "make every meal dairy free". Gemini suggests the changes, each with a tick box; deletions start unticked. Press "Make these changes" to make the ticked ones, and "Undo" to put them all back. Your request, food preferences, this week's meals and every meal with its ingredients and recipe are sent to Google.
    - If the app cannot read the best-before dates you said, and you have added your own Gemini key in Settings, press "Ask Gemini to read it". Only those words, the date and this week's food names are sent to Google.
  Sharing with someone:
    - To plan meals together, save your meals in Google Drive (Settings, "Use Google Drive"), then type the other person's Google address under "Share with someone" in Settings and press "Share". Google emails them a link.
    - They open the link, sign in to Google Drive in the app with their own account, press "Accept" and choose the one file Google shows them. Their meals are then shared back with you the same way: open the link in Google's email to you and press "Accept" too.
    - From then on each of you sees the other's changes within a minute while the app is open, and straight away when you press "Sync now". If you both change the same meal, the most recent change wins. They can never change your file in Drive, only their own. Press "Stop sharing" beside their address to end it both ways: they no longer see yours, and theirs no longer come in. If they stop sharing, the app notices within two minutes while it is open, ends it on your side too, and shows a note with OK; their meals already here stay.
  Backups and moving to another device:
    - Open "Import and export" and press "Download backup" now and then. To bring your meals back, or to move them to another phone, choose the file under "Restore a backup" and press "Restore backup". Your food preferences, extra items and list of shops in the file come back too.
    - At the top of "Import and export", "Ask an AI" helps another AI work with your meals. Write what you want and tick what it may see (your food preferences, meals and this week), then press "Copy prompt" to paste it into any AI, or "Open in Claude". With your own Gemini key you can also press "Ask Gemini here". Nothing is sent until you press one of these. Under "For AI assistants and other apps" is a link to the file format, which an AI or another app can use to write a file this app restores.
    - When Gemini answers in "Ask an AI", its answer opens rather than filling the page. A file it wrote can be saved with "Download Gemini's file", or put straight in with "Apply Gemini's changes"; press "Undo" to put back what it changed. A screen it built opens in a new tab with "Open Gemini's page", and "Save this page" keeps it under "Saved pages", where you can open, rename or delete it. A review in plain words opens in a new tab with "Open Gemini's answer".
    - To have the same meals on your phone and your computer, choose "Use Google Drive" in Settings on each and sign in with the same Google account. That choice is for all the apps. If you keep them in a folder instead, choose the folder once in Settings. It is remembered; if the browser needs your OK again, press Open the folder in the notice at the top.
    - The foot of every page shows the app's version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.
  More room on a computer:
    - On a computer, press "Hide menu" at the top of the menu on the left to give the page the whole width of the window. Press "Show menu" at the top of the page to bring it back. The app remembers which you chose in this browser. On a phone the menu is always the one the menu button opens.
- **list-items**: no other elements.
- **varied-week**: "Picking the week" has, after the favourites paragraph: `Press "Pick a varied week" to fill the empty places for you: it mixes the main proteins, keeps about two nights vegetarian, prefers your favourites and leaves the meals you already ticked. The line under the count shows the mix. Untick any you do not want and tick others in their place.`
- **shops**: "Adding meals" has, before the paragraph on changing an ingredient: `The Shop box offers your shops, narrowing to the ones that match as you type; a shop you type that is not on the list is added to it. In Settings, under "Shops", add a shop, put them in order with "Up" and "Down", rename one, or remove one. Renaming a shop changes it on every ingredient and extra item that uses it; removing one leaves them as they are.` The restore paragraph ends `Your food preferences, extra items and list of shops in the file come back too.`
- **receipt**: "Shopping" ends with a paragraph starting `After shopping, open "Scan a receipt" and paste the receipt's text.` that says how to copy the text off a photo on a phone, the two read buttons, how to check each line, and ends `then press "Save these". Each line you tick off leaves this week's list, and each new one is saved as an extra item at the receipt's shop.`
- **select-meals**: "Adding meals" ends, after the recipe paragraph, with exactly: `To tidy up several meals at once, press "Select meals" on the Meals page and tick them, or press "Select all". Then press "Make inactive", "Make active" or "Delete"; deleting asks you to confirm first. An inactive meal stays saved with its ingredients and recipe, but it is taken out of this week and left out of "Pick meals", "Pick a varied week" and Gemini's meal ideas until you make it active again. Once any meal is inactive, choose "Active meals", "Inactive meals" or "All meals" under "Show" to see them.` ("Menu planner: bulk delete and deactivate meals").
- **takeaways**: a section headed `Takeaways nearby` comes straight after "The week in order", with exactly these two paragraphs ("Menu planner: ask Gemini for takeaways nearby"):
  - `Open "Takeaways nearby" in the menu and type where you are, such as a suburb, town or street. Or press "Use my location" to have your browser fill it in; it asks you first. Under "What do you feel like?", write what you fancy, such as "cheap Thai" or "somewhere quiet for a family dinner", or leave it empty. Press "Search on Google Maps" to see places on the map; this needs no Gemini key.`
  - `With your own Gemini key in Settings, press "Ask Gemini" to have it suggest up to 8 restaurants and takeaway shops, each with its food, address, a line on why it suits you and a link to look it up on Google Maps. Gemini is told your food preferences and allergies, but it can name a place that has closed or moved, so check each one on the map before you go or order, and ask the place about allergies yourself. Where you are, what you feel like and your food preferences are sent to Google; nothing is saved.`
  The food preferences paragraph in "Gemini, if you want it" says `Gemini is told these when it suggests meals or places to eat, or writes a recipe`.

## Out of scope
Links, pictures.

## Exact code
Written against the current file; not yet run in a scratch copy. A block that does not match leaves the file as it was.

```
<<<<<<< SEARCH
      'Press "Earlier" or "Later" to move a meal yourself. Press "Sort by best-before dates" to put them back in date order.'
    ]
  },
=======
      'Press "Earlier" or "Later" to move a meal yourself. Press "Sort by best-before dates" to put them back in date order.'
    ]
  },
  {
    heading: 'Takeaways nearby',
    paragraphs: [
      'Open "Takeaways nearby" in the menu and type where you are, such as a suburb, town or street. Or press "Use my location" to have your browser fill it in; it asks you first. Under "What do you feel like?", write what you fancy, such as "cheap Thai" or "somewhere quiet for a family dinner", or leave it empty. Press "Search on Google Maps" to see places on the map; this needs no Gemini key.',
      'With your own Gemini key in Settings, press "Ask Gemini" to have it suggest up to 8 restaurants and takeaway shops, each with its food, address, a line on why it suits you and a link to look it up on Google Maps. Gemini is told your food preferences and allergies, but it can name a place that has closed or moved, so check each one on the map before you go or order, and ask the place about allergies yourself. Where you are, what you feel like and your food preferences are sent to Google; nothing is saved.'
    ]
  },
>>>>>>> REPLACE
<<<<<<< SEARCH
Gemini is told these when it suggests meals or writes a recipe, and
=======
Gemini is told these when it suggests meals or places to eat, or writes a recipe, and
>>>>>>> REPLACE
```
