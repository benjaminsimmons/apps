import { SHARING_WORKS } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your meals are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Menu planner server and no account.',
      'The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.',
      'A Google Drive sign-in lasts about an hour. The app renews it by itself when you open it, or when you move to another page, by going to Google and straight back. If Google needs an answer from you, press "Reconnect Google Drive"; until then your changes are saved on this device, and they sync once you have signed in.',
      'Menu planner keeps its own file, separate from the other apps\', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-menu-planner.json.',
      SHARING_WORKS,
      'You and someone you share with, or your phone and your computer, can change the week at the same time: every tick, extra item, picked meal and best-before date is kept, and the same extra item added by both, such as coffee, becomes one. Only when both change the same thing does the newest change win, and a week never shows more meals than it has room for. The weeks ahead work the same way, and when one of you presses "Start next week", it starts for both of you. If you both change the same saved week at once, the newest change is kept. If one of you decides what comes in, the other\'s changes wait for a yes. Every device needs the newest version of the app for this.'
    ]
  },
  {
    heading: 'How the weeks follow on',
    paragraphs: [
      'Each week starts the day after the one before it ends, so only this week has a first day of its own to change. The next week starts only when one of you presses the button. If it is pressed after that whole week has gone by, it starts that day instead.',
      'A finished week is kept in your data file, out of sight. Once it is a year old, its meals, dates and ticks are removed the next time a week is started. The shopping list adds up the meals on the days you chose, from this week and the ones after it, and a tick remembers how many of the week\'s days it covers. Days you change on the list stay until you press "Back to the usual days", the next week starts or you close the app, and they are not saved.'
    ]
  },
  {
    heading: 'Listening for dates',
    paragraphs: [
      '"Speak the dates" uses your browser\'s own speech recognition. Some browsers send the sound to their maker, such as Google for Chrome, to turn it into words; the app only receives the words. Where a browser cannot listen, you type instead.',
      'The app reads the dates itself, and matches each food to this week\'s ingredients that have "Check its best-before date" ticked, by the words they share. The box starts ticked for fresh meat, fish, milk and other food that goes off within a week, worked out from the ingredient\'s name and aisle; your data file keeps only the boxes you changed.'
    ]
  },
  {
    heading: 'How the week is put in order',
    paragraphs: [
      'Each meal takes the earliest best-before date among its ingredients that have "Check its best-before date" ticked. Meals are put on days from the earliest date to the latest, and meals with no dates come last. Meals with the same date stay next to each other. Breakfasts, lunches and dinners are each put in order by themselves, so a lunch never takes a dinner\'s place.',
      '"Pick a varied week" is worked out by the app itself, with no Gemini. It takes each meal\'s main protein from the first ingredient that names one, such as chicken, beef or salmon, or from an ingredient in the meat or fish aisle. A meal tagged vegetarian or vegan, or with no meat or fish, counts as vegetarian. It then adds meals one at a time, choosing one that suits the season before any that does not, then one not already picked for another meal of the day or for the week after it or, when planning ahead, the week before it, then a protein not yet among the meals picked for that meal of the day, then a favourite, then the meal higher in your list, so the same meals always give the same choice.',
      'An inactive meal stays in your data file, with its ingredients and recipe, and reaches your other devices like any change, but "Pick meals" and "Pick a varied week" leave it out, and making it inactive takes it out of this week and the ones after it. When you ask Gemini to suggest meals, only your active meals are named as the meals you have, and the inactive ones are named as meals not to suggest. "Change meals in bulk" and "Ask an AI" still include every meal.'
    ]
  },
  {
    heading: 'Meals for each season',
    paragraphs: [
      'Summer is December to February, autumn March to May, winter June to August and spring September to November. When you pick meals, the day your week starts decides the season; with no week yet, it is today. The Meals page and Gemini\'s ideas go by today\'s date. A version for one season is a meal of its own, so changing one never changes the other.'
    ]
  },
  {
    heading: 'What is in the freezer',
    paragraphs: [
      'Each snack or dessert keeps its batches by the day they were made, and "Take one" always counts down the oldest. When a batch is planned, its ingredients join the shopping list with the meals\' and are added up with them. Planning another batch in the same week puts back anything you had ticked off that only this snack needs.',
      'If two devices change the same snack at the same time, such as each taking one out, the newest change is kept, so the count can be one out. Correct it on the snack\'s own page.'
    ]
  },
  {
    heading: 'Food preferences',
    paragraphs: [
      'Your food preferences are kept with your meals. The app itself checks each meal\'s name and ingredients against them, including related foods, such as cheese for lactose free or prawns for shellfish, and marks a meal that clashes. It may miss a food it does not know, so always check the ingredients yourself for allergies. The Preferences box, in your own words, is only passed to Gemini: the app does not check meals against it. It is saved apart from the allergies and foods you don\'t eat, so when two devices change them at the same time, the newer change of each is kept.'
    ]
  },
  {
    heading: 'What needs the internet',
    paragraphs: [
      'Only opening Menu planner for the first time, syncing with Google Drive if you choose it, listening in browsers that turn speech into words online, the AI helper, and the Google Maps links on "Takeaways nearby". Everything else works offline: with a folder or Google Drive too, each device keeps its own copy, opens from it, saves to it first and syncs by itself when it can.'
    ]
  },
  {
    heading: 'The AI helper',
    paragraphs: [
      'It is optional and uses your own Gemini key from Google. To suggest meals, what you write, the names of your meals and your shops, the season, which meals you plan each day and your food preferences are sent, only when you press "Ask Gemini", and nothing is added until you press "Add". To write a recipe, the meal\'s name, its ingredients, how many it serves, how long it takes and your food preferences are sent, only when you press "Write with Gemini", and nothing is saved until you press "Save recipe". For snacks and desserts to freeze, it is the same: your words, the names of the ones you have, your shops and food preferences for ideas, and that snack\'s name, ingredients and portions for a recipe. To read dates, only the words you ask it to read, today\'s date and the names of the food in the week you chose are sent, only when you press "Ask Gemini to read it".',
      'To estimate a meal\'s nutrition, the meal\'s name, ingredients, recipe and how many it serves are sent, only when you press "Estimate with Gemini". The numbers go in the boxes for you to check, and nothing is saved until you press "Save nutrition".',
      'The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your food preferences, meals, this week with which meals you plan each day, and freezer snacks). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.',
      'The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.',
      '"Scan a receipt" reads the pasted text with the app\'s own code: it drops prices, codes, totals and payment lines, and matches each line to the shopping list by the words they share. "Read the text with Gemini" sends only the receipt\'s text and the names of your shops, "Read the photo with Gemini" sends the photo and those names, and nothing is saved until you press "Save these".',
      '"Takeaways nearby" asks Gemini only when you press "Ask Gemini", sending where you are, what you feel like and your food preferences, and nothing about your meals. "Use my location" asks your browser where this device is, only when you press it, and puts it in the box as two numbers, latitude and longitude, that you can see and change before anything is sent. The app keeps neither the place nor the answer. Gemini looks the places up with live Google Search, working out the suburb first when the box holds a latitude and longitude, and the page lists the pages and searches it used under "Google sources". If your key cannot use live search, the page says so and points you to "Search on Google Maps". "Search on Google Maps" and each "Look up" link open Google Maps with the place in the web address, so Google sees it when that page opens.',
      '"Change meals in bulk" sends your request, your food preferences, this week\'s meals and every meal with its ingredients, recipe, tags, seasons, which meals of the day it suits, how many it serves and how long it takes, only when you press "Ask Gemini". Gemini can only suggest changes the app already knows how to make, and nothing changes until you press "Make these changes".',
      'A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini\'s changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.'
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every meal, your weeks, your saved weeks and your freezer snacks. Restoring it brings every meal, saved week and freezer snack in it back as it was, and keeps any that are not in it.'
    ]
  }
]

export const MENU_HOW_SECTIONS = HOW.map((s) => s.heading)

export function MenuHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How Menu planner works</h1>
      {HOW.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </section>
      ))}
    </section>
  )
}
