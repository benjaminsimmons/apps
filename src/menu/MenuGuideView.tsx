import { sharingGuide } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const GUIDE = [
  {
    heading: 'Adding meals',
    paragraphs: [
      'Open "Meals" in the menu, type the meal\'s name, such as "Spaghetti bolognese", and press "Add meal". Until you have a meal, "This week" shows "Add your first meal", which opens the same page.',
      'On the meal\'s page, add each ingredient: what it is, how much, the shop you buy it at (such as ALDI or Coles) and its aisle (such as Meat, Fruit and veg or Frozen). Press "Add ingredient" after each one.',
      'The Shop box offers your shops, narrowing to the ones that match as you type; a shop you type that is not on the list is added to it. In Settings, under "Shops", add a shop, put them in order with "Up" and "Down", rename one, or remove one. Renaming a shop changes it on every ingredient and extra item that uses it, freezer snacks included; removing one leaves them as they are.',
      'To change an ingredient, press "Change" beside it. To rename or delete the meal, open "Meal options" at the bottom.',
      'To cook a meal for more or fewer people, fill in how many "The amounts are for (people)" above its ingredients, then "Cook for (people)". The amounts change there and on the shopping list. An amount in words, such as "a handful", stays as you typed it, and so does the recipe\'s text; "Change" beside an ingredient shows the amount you typed.',
      'To bring in a recipe from a web page, copy it there, open "Bring in a recipe from a web page" on the Meals page, paste it and press "Read the recipe". Check the name, how many it feeds, the ingredients and the method, and change what is not right; then press "Add this meal". It is read on your device, and nothing is sent anywhere.',
      'To keep a meal\'s calories, protein, carbs and fibre, press "Add nutrition" or "Change nutrition" below its ingredients, type the numbers you know and press "Save nutrition". They are for one serving, so "Cook for" does not change them. With your own Gemini key in Settings, press "Estimate with Gemini" to fill in the boxes, check the numbers, then press "Save nutrition". The numbers do not change when you change the ingredients, so type or estimate them again after that.',
      'At the top of the meal\'s page, "Recipe" shows how to make the meal. Press "Add a recipe" or "Change recipe" to type or paste it in, then "Save recipe". With your own Gemini key in Settings, press "Write with Gemini" in the recipe box to have it written from the meal, its ingredients and your food preferences. The method goes in the box, and any ingredients it uses that the meal does not have yet are listed under "Add these ingredients", all ticked. Untick any you don\'t want, check the method, then press "Save recipe" to save it and add the ticked ingredients.',
      'To tidy up several meals at once, press "Select meals" on the Meals page and tick them, or press "Select all". Then press "Make inactive", "Make active" or "Delete"; deleting asks you to confirm first. An inactive meal stays saved with its ingredients and recipe, but it is taken out of this week and the ones after it, and left out of "Pick meals", "Pick a varied week" and Gemini\'s meal ideas until you make it active again. Once any meal is inactive, choose "Active meals", "Inactive meals" or "All meals" under "Show" to see them.'
    ]
  },
  {
    heading: 'Picking the week',
    paragraphs: [
      'Open "Pick meals" and tick seven meals, or as many as you chose in Settings. They are not tied to days yet. To have the same meal on several days, press "+" beside it, and "−" to take a day off.',
      'Press the star beside a meal on the Meals page to make it a favourite, and again to undo it. Favourites come first in the meal list, and under "Pick meals" they are marked "Favourite" and come first among the meals that suit the season. Tick "Only favourites" to see just those.',
      'Press "Pick a varied week" to fill the empty places for you: it mixes the main proteins, keeps about two nights vegetarian when it can, prefers your favourites and leaves the meals you already ticked. The line under the count shows the mix. Untick any you do not want and tick others in their place.',
      'When the week is over, "This week" says so at the top. Press "Start next week", and the next week, with any meals you picked for it, becomes this week. Extra items you did not tick off stay on the list unless you untick that box. Nothing changes until you press it. To start sooner, open "Start next week early" at the bottom. You cannot go back to a finished week.',
      'To use a week again, open "Saved weeks" on the same page while its meals are picked, type a name, such as "Easy week", and press "Save week". Later, press "Use" beside it to put its meals in the week you chose at the top. Changing the week afterwards does not change the saved one. Press "Change" beside it to rename it, replace its meals with the chosen week\'s, or delete it. A meal you have since deleted or made inactive is left out, and so are the last ones when there are more than the week has room for; the page says so.'
    ]
  },
  {
    heading: 'Planning several weeks ahead',
    paragraphs: [
      'The row of weeks at the top of "This week", "Pick meals" and "Best-before dates" shows each week\'s dates and how many dinners are picked. Press "Next week", or one after it, and the page is about that week until you press another. Each has its own meals, order and best-before dates. A meal already in another week says so, such as "Also this week", and you can still tick it.',
      'In Settings, under "How you plan and shop", choose how many days are in each plan, how many breakfasts, lunches and dinners, how many plans ahead you can fill in, and how many days to shop for, then press "Save". With five dinners in seven days, the other two show as "Free night", which you can move like a meal. When a plan is not seven days, the weeks are called plans, such as "Next plan".',
      'If the days or meals change, choose whether that starts with the next week or now. Any meals that would come off are named before you save. Those settings are the same for everyone you share the week with.',
      'To change the day this week starts on, open "Change the first day" at the bottom of "This week". The weeks after it move with it.'
    ]
  },
  {
    heading: 'Breakfasts and lunches',
    paragraphs: [
      'The app plans dinners until you choose otherwise. In Settings, under "How you plan and shop", tick Breakfast, Lunch or Dinner, choose how many of each, and press "Save"; at least one stays ticked. Unticking one takes its picked meals off the week and the shopping list, from the next week or now, as you choose. Ticking it again during the same week brings them back.',
      'Tell the app which meals suit which: open a meal, press "Good for" and tick them. A meal can suit more than one. Every meal is good for dinner until you change it, so mark some for lunch before you pick lunches. With a Gemini key, "Change meals in bulk" can mark many at once.',
      '"Pick meals" then has a tab for each, such as "Lunch 5 of 7", showing only the meals that suit it. "Pick a varied week" fills the tab you are on.',
      '"This week" shows each day with its meals. Press "Move" beside one, then "Earlier" or "Later"; a lunch swaps only with another lunch. Where nothing is picked for a day, press "Pick a lunch" to choose one.'
    ]
  },
  {
    heading: 'Meals for each season',
    paragraphs: [
      'Open a meal and press "Seasons" to tick the ones it suits, such as winter for a stew. With none ticked, it suits all year. The seasons are Australia\'s.',
      'To cook it differently in one season, choose the season there and press "Make this version". You get a copy to change, such as "Roast chicken (summer)" with salad in place of the vegetables, and the first meal is left for its other seasons. Make every version from the first meal, so no season has two. If the first meal is already picked for this week, it stays there. If you delete a version later, tick its season again on the first meal.',
      'Under "Pick meals", meals that suit the season come first and the others are at the end of the list, where you can still tick them. "Pick a varied week" uses those only when nothing else is left. On the Meals page, "Only meals for summer", or whichever season it is, shows just those; it appears once a meal has a season ticked.',
      'With a Gemini key, "Change meals in bulk" can mark many at once: ask it to mark each meal with the seasons it suits. It makes up to 50 changes at a time, so ask again if you have more meals than that. "Suggest meals with Gemini" suggests meals for the season it is now, unless you ask for something else.'
    ]
  },
  {
    heading: 'Shopping',
    paragraphs: [
      '"Shopping list" lists everything the picked meals and any planned freezer batches need, sorted by shop, then by aisle within each shop. It covers the days at the top: this week, or as many days as you chose in Settings. Press the line that says which days, then change "From" or press "−" or "+", for this shop only, such as three days for a quick top-up or ten to run into next week. Each item says which days it is for. The same ingredient from two meals is on one line, with its amounts added up when they are in the same unit. A meal on several days is marked, such as "Vegetable soup (3 days)", with its amounts multiplied to match; one picked for lunch and dinner says "times" instead, such as "Vegetable soup (2 times)". An amount in words cannot be multiplied, so it says "3 times" beside it.',
      'Press "Copy list" to paste the list into a note or a message.',
      'Tick anything you have bought or already have at home: it moves to "Ticked off" at the bottom, and unticking it there puts it back. A tick covers the days you are shopping for, so what you need after them still shows on a longer list. To add something no meal needs, such as milk or toilet paper, type it under "Add an item" and press "Add". Open "Shop and aisle" first to say where it is sold. Things you have added before are suggested as you type, with their shop and aisle. "Remove" takes one off this week\'s list. The next week has a list of its own, where only what you bought ahead for it is ticked. What a planned freezer batch needs is carried over, and so are extra items you keep.',
      '"Extra items" in the menu keeps the things you add this way. There you can add, rename, change the shop or aisle of, or delete each one.',
      'After shopping, open "Scan a receipt" and paste the receipt\'s text. On a phone, open a photo of the receipt, select its text and copy it (Live Text on an iPhone, Google Lens on Android). Press "Read the text", or, with your own Gemini key in Settings, "Read the text with Gemini" for a messy one. With a key you can also choose "Photo of the receipt", take or pick a photo, and press "Read the photo with Gemini". Check each line: the app guesses which shopping list item it is, or that it is something new. Change the guess, fix the name, choose an aisle, or choose "Leave it out", then press "Save these". Each line you tick off leaves the list, and each new one is saved as an extra item at the receipt\'s shop.'
    ]
  },
  {
    heading: 'Best-before dates',
    paragraphs: [
      'After shopping, open "Best-before dates", press "Speak the dates", open the fridge and read out each food and its date, such as "mince meat 1st Jan, chicken 2nd Jan".',
      'If your browser cannot listen, type the same words into the box and press "Read the dates". Dates can be said as 1st Jan, 1 January, 2/1, today, tomorrow or a day of the week.',
      'Only food that goes off within the week is asked about, such as fresh meat, fish, milk and salad leaves, going by each ingredient\'s name and aisle. To add a food or leave one out, open its meal, press "Change" beside it, tick or untick "Check its best-before date", and press "Save ingredient".',
      'Each food is matched to this week\'s ingredients. If the app is not sure which one you meant, it asks you to choose. You can also set or correct any date by hand in the list at the bottom.'
    ]
  },
  {
    heading: 'The week in order',
    paragraphs: [
      '"This week" puts the meals on days so the food that goes off soonest is eaten first. A meal whose food would be past its date by its day is marked "Past its best-before by then".',
      'Press "Earlier" or "Later" to move a meal yourself. With more than one meal a day, press "Move" first. Press "Sort by best-before dates" to put them back in date order.'
    ]
  },
  {
    heading: 'Snacks and desserts for the freezer',
    paragraphs: [
      'Open "Freezer snacks" in the menu to keep things you make at home and freeze, such as muffins or a dessert, so there is always something ready. Fill in the name, whether it is a snack or a dessert, how many portions one batch makes, when to remind you to make more and how many months it keeps, then press "Add it". On its page, add what one batch needs under "Ingredients", and a recipe if you like. These are kept apart from your meals, so they never fill a night of the week.',
      'Press "Plan a batch" to put what it needs on this week\'s shopping list, marked "(to freeze)". It stays there, into the next week too, until you have made it or press "Cancel the batch". Something already ticked off for a meal, another batch or an extra item stays under "Ticked off", so check there that you have enough for the batch too. The next week has its own ticks, so make the batch first, or tick what you have again afterwards.',
      'When you have made it, press its name, fill in how many portions went in the freezer and the day under "I made a batch", and press "Add to the freezer".',
      'Press "Take one" each time you take a portion out. It comes off the oldest batch, so eat that one first; "Put it back", which shows on the "Freezer snacks" page straight after, undoes it. If the count is wrong, type the right number beside the batch on the snack\'s own page and press "Save".',
      'When only as many are left as you chose, or fewer, it is marked "Time to make more", and the Shopping list says it is running low. The "best by" date is the day the batch was made plus the months you chose. How long food keeps its quality in a freezer depends on what it is, so check a food safety guide if you are not sure.'
    ]
  },
  {
    heading: 'Takeaways nearby',
    paragraphs: [
      'Open "Takeaways nearby" in the menu and type where you are, such as a suburb, town or street. Or press "Use my location" to have your browser fill it in; it asks you first. Under "What do you feel like?", write what you fancy, such as "cheap Thai" or "somewhere quiet for a family dinner", or leave it empty. Press "Search on Google Maps" to see places on the map; this needs no Gemini key.',
      'With your own Gemini key in Settings, press "Ask Gemini" to have it search Google for up to 8 restaurants and takeaway shops near you, each with its food, address, a line on why it suits you and a link to look it up on Google Maps. Under "Google sources" are the pages Gemini used and what it searched for, so you can check them. Gemini is told your food preferences and allergies, but Google can be out of date, so check each place on the map before you go or order, and ask the place about allergies yourself. Most free Gemini keys do not include live Google search; when Google refuses, the page says so with Google\'s reason, and you can use "Search on Google Maps" instead. Where you are, what you feel like and your food preferences are sent to Google; nothing is saved.'
    ]
  },
  {
    heading: 'Gemini, if you want it',
    paragraphs: [
      'With your own Gemini key in Settings, open "Suggest meals with Gemini" on the Meals page, write what you would like, such as "quick dinners with chicken", and press "Ask Gemini". What you write, the names of your meals and shops, the season, which meals you plan each day and your food preferences are sent to Google. Check each meal and its ingredients, then press "Add" to put it in your meals. You can change it afterwards like any other meal.',
      '"Suggest snacks and desserts with Gemini" on the "Freezer snacks" page does the same for things to freeze. What you write, the names of your freezer snacks and shops, and your food preferences are sent to Google.',
      'Under "Food preferences" in Settings, write the foods you don\'t eat and any allergies, with a comma between each, and choose how simple recipes should be. In the Preferences box, say in your own words what you like, such as "low carb or keto; we like beef, chicken, tuna and salmon; one protein and 3 veg". Then press "Save preferences". Gemini is told these when it suggests meals or places to eat, or writes a recipe, and a meal that clashes with them is marked "Clashes with" on the Meals page and on its own page.',
      'If the app cannot read the best-before dates you said, and you have added your own Gemini key in Settings, press "Ask Gemini to read it". Only those words, the date and the names of the food in the week you chose are sent to Google.',
      '"Change meals in bulk" in the menu takes a change across all your meals in plain words, such as "make every meal dairy free". Gemini suggests the changes, each with a tick box; deletions start unticked. Press "Make these changes" to make the ticked ones, and "Undo" to put them all back. Your request, food preferences, this week\'s meals and every meal with its ingredients, recipe, seasons and which meals of the day it suits are sent to Google.'
    ]
  },
  sharingGuide({
    why: 'To plan meals together', ticks: 'Tick the meals to share, and "This week, its shopping list and saved weeks": the meals picked for this week and the ones after it, and your saved weeks with their meals, go with it. A version you make for another season is a new meal, so tick it too.', apart: 'Your freezer snacks, food preferences and saved pages are shared only when you tick them.',
    also: ['With the week go its meals, your saved weeks and their meals, the extra items on its list, your list of shops and how you plan and shop. What a planned freezer batch needs is on their list only if you tick "Freezer snacks" too. Your other saved extra items stay with you.', 'Each of you has a week of your own to start with, so tick "This week, its shopping list and saved weeks" on both sides to plan the same week and keep the same saved weeks. The two weeks are put together, so untick any meal you do not want; if one of you has gone on to later weeks, you both move to the latest. After that you can both change any week at the same time. If one of you decides, the other\'s changes wait for a yes.',
      'If you shared Menu planner before you could choose, the other person goes on getting all of it until you change what they get. Google then emails them a new link to accept.'],
  }),
  {
    heading: 'Backups and moving to another device',
    paragraphs: [
      'Open "Import and export" and press "Download backup" now and then. To bring your meals back, or to move them to another phone, choose the file under "Restore a backup" and press "Restore backup". Your food preferences, extra items, freezer snacks, saved weeks, list of shops and which meals you plan each day in the file come back too.',
      'At the top of "Import and export", "Ask an AI" helps another AI work with your meals. Write what you want and tick what it may see (your food preferences, meals, this week with which meals you plan each day, and freezer snacks), then press "Copy prompt" to paste it into any AI, or "Open in Claude". With your own Gemini key you can also press "Ask Gemini here". Nothing is sent until you press one of these. Under "For AI assistants and other apps" is a link to the file format, which an AI or another app can use to write a file this app restores.',
      'When Gemini answers in "Ask an AI", its answer opens rather than filling the page. A file it wrote can be saved with "Download Gemini\'s file", or put straight in with "Apply Gemini\'s changes"; press "Undo" to put back what it changed. A screen it built opens in a new tab with "Open Gemini\'s page", and "Save this page" keeps it under "Saved pages", where you can open, rename or delete it. A review in plain words opens in a new tab with "Open Gemini\'s answer".',
      'To have the same meals on your phone and your computer, choose "Use Google Drive" in Settings on each and sign in with the same Google account. That choice is for all the apps. If you keep them in a folder instead, choose the folder once in Settings. It is remembered; if the browser needs your OK again, press Open the folder in the notice at the top.',
      'The foot of every page shows the app\'s version and when it was last updated. Press "What changed" there to see what is new, or "Install" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it.'
    ]},
  {
    heading: 'More room on a computer',
    paragraphs: [
      'On a computer, press "Hide menu" at the top of the menu on the left to give the page the whole width of the window. Press "Show menu" at the top of the page to bring it back. The app remembers which you chose in this browser. On a phone the menu is always the one the menu button opens.'
    ]
  }
]

export const MENU_GUIDE_SECTIONS = GUIDE.map((s) => s.heading)

export function MenuGuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Menu planner user guide</h1>
      <p>Menu planner keeps your meals and what each one needs, makes the week's shopping list sorted by shop and aisle, and puts the week in order so food is eaten before its best-before date. It is free, needs no account, and works without the internet.</p>
      
      {GUIDE.map((section) => (
        <>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </>
      ))}
    </section>
  )
}
