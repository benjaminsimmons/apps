import type { JSX } from 'react'

const HOW = [
  {
    heading: 'Where your meals are kept',
    paragraphs: [
      'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Menu planner server and no account.',
      'The folder is remembered, so you choose it once. If the browser needs your OK to open it again, a notice at the top says so: press Open the folder. The choice is for all the apps, not just this one.',
      'A Google Drive sign-in lasts about an hour. The app renews it by itself when you open it, or when you move to another page, by going to Google and straight back. If Google needs an answer from you, press "Reconnect Google Drive"; until then your changes are saved on this device, and they sync once you have signed in.',
      'Menu planner keeps its own file, separate from the other apps\', so they never mix. In Google Drive the file is named with your Google address, such as you@gmail.com-menu-planner.json.',
      'When you share with someone, each of you keeps your own file in your own Google Drive. Each app reads the other person\'s file, merges any newer changes into yours and saves them, so both files end up the same. A small file in your own Drive, sharing.json, lists who you share each app with, and anyone who stopped sharing until you press OK on the note about it. If the other person\'s file cannot be found on checks about a minute apart, they have stopped sharing, so the app takes their access to your file away too; Google Drive saying it is too busy does not count. Nothing is kept anywhere else.'
    ]
  },
  {
    heading: 'Listening for dates',
    paragraphs: [
      '"Speak the dates" uses your browser\'s own speech recognition. Some browsers send the sound to their maker, such as Google for Chrome, to turn it into words; the app only receives the words. Where a browser cannot listen, you type instead.',
      'The app reads the dates itself, and matches each food to this week\'s ingredients by the words they share.'
    ]
  },
  {
    heading: 'How the week is put in order',
    paragraphs: [
      'Each meal takes the earliest best-before date among its ingredients. Meals are put on days from the earliest date to the latest, and meals with no dates come last. Meals with the same date stay next to each other.',
      '"Pick a varied week" is worked out by the app itself, with no Gemini. It takes each meal\'s main protein from the first ingredient that names one, such as chicken, beef or salmon, or from an ingredient in the meat or fish aisle. A meal tagged vegetarian or vegan, or with no meat or fish, counts as vegetarian. It then adds meals one at a time, choosing a protein not yet in the week, then a favourite, then the meal higher in your list, so the same meals always give the same choice.',
      'An inactive meal stays in your data file, with its ingredients and recipe, and reaches your other devices like any change, but "Pick meals" and "Pick a varied week" leave it out, and making it inactive takes it out of this week. When you ask Gemini to suggest meals, only your active meals are named as the meals you have, and the inactive ones are named as meals not to suggest. "Change meals in bulk" and "Ask an AI" still include every meal.'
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
      'It is optional and uses your own Gemini key from Google. To suggest meals, what you write, the names of your meals and your shops, and your food preferences are sent, only when you press "Ask Gemini", and nothing is added until you press "Add". To write a recipe, the meal\'s name, its ingredients, how many it serves, how long it takes and your food preferences are sent, only when you press "Write with Gemini", and nothing is saved until you press "Save recipe". To read dates, only the words you ask it to read, today\'s date and the names of this week\'s food are sent, only when you press "Ask Gemini to read it".',
      'The "Ask an AI" panel on Import and export asks Gemini only when you press "Ask Gemini here" or "Improve my wording with Gemini", sending what you wrote and the parts you left ticked (your food preferences, meals and this week). "Copy prompt" sends nothing; "Open in Claude" puts the prompt in a claude.ai address, so it reaches Claude when that page opens.',
      'The key is kept in this browser and, when you use Google Drive, in a hidden folder of your own Drive.',
      '"Scan a receipt" reads the pasted text with the app\'s own code: it drops prices, codes, totals and payment lines, and matches each line to this week\'s shopping list by the words they share. "Read it with Gemini" sends only the receipt\'s text and the names of your shops, and nothing is saved until you press "Save these".',
      '"Takeaways nearby" asks Gemini only when you press "Ask Gemini", sending where you are, what you feel like and your food preferences, and nothing about your meals. "Use my location" asks your browser where this device is, only when you press it, and puts it in the box as two numbers, latitude and longitude, that you can see and change before anything is sent. The app keeps neither the place nor the answer. Gemini looks the places up with live Google Search, working out the suburb first when the box holds a latitude and longitude, and the page lists the pages and searches it used under "Google sources". If your key cannot use live search, the page says so and points you to "Search on Google Maps". "Search on Google Maps" and each "Look up" link open Google Maps with the place in the web address, so Google sees it when that page opens.',
      '"Change meals in bulk" sends your request, your food preferences, this week\'s meals and every meal with its ingredients, recipe, tags, how many it serves and how long it takes, only when you press "Ask Gemini". Gemini can only suggest changes the app already knows how to make, and nothing changes until you press "Make these changes".',
      'A screen Gemini builds opens in its own tab inside a sealed box: it cannot reach the internet or read your data, though it can open a file you choose. Saved pages are kept in your data file with everything else. "Apply Gemini\'s changes" first checks that the answer is a file this app can read, and "Undo" puts back what it changed and removes what it added.'
    ]
  },
  {
    heading: 'Backups',
    paragraphs: [
      'A backup is one file holding every meal and this week\'s plan. Restoring it brings every meal in it back as it was, and keeps any meals that are not in it.'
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
