import { sharingGuide } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const GUIDE = [
  {
    heading: "Making a trip",
    paragraphs: [
      "Choose \"New trip\" in the menu, give the trip a name, pick its first and last day, and press \"Make trip\".",
      "Your trips are listed in the menu with how many days are left before each one, such as 12d. \"Now\" means you are on it, and \"Done\" means it is over.",
      "To change a trip's name or dates, or to delete it, open the trip and choose \"Trip options\" below its days. Any bookings left outside the new dates are listed above the days, to move or delete."
    ]
  },
  {
    heading: "Adding bookings",
    paragraphs: [
      "Open a trip and press \"Add booking\". Choose the type (flight, stay, train, car, activity or other), give it a title such as \"Flight to Lisbon\", and pick the day. Add the time, place and booking reference if you have them. \"Save booking\" stays at the top of the form. \"Close\" saves what you changed too, and the trip then says so.",
      "Each day of the trip shows its bookings in time order. Bookings with no time come first, as \"Any time\". Days in a row with nothing booked share one line; press \"Add\" there to add a booking to them. Days in different stays, and a check-out day, have their own line.",
      "A stay can have a check-out date. It then shows on every day it covers, as \"Staying\", and as \"Check out\" on the last one.",
      "Tap a booking to change it or delete it."
    ]
  },
  {
    heading: "Still to book",
    paragraphs: [
      "Untick \"Already booked\" for something you still need to book, such as a hotel for the last night.",
      "Everything still to book is listed at the top of the trip, so nothing is forgotten. It is also marked \"To book\" on its day."
    ]
  },
  {
    heading: "Costs and a budget",
    paragraphs: [
      "Give a booking its cost in dollars, and \"Costs\" below the trip's days adds them up. Type what the trip may cost under \"Budget for the trip ($)\" and press \"Save budget\" to see how much is left, or how far over you are. Clear the box and save to take the budget off. Costs in another currency need changing to dollars first."
    ]
  },
  {
    heading: "To do",
    paragraphs: [
      "Each trip has its own to-do list below its costs, for things like ordering currency or renewing a passport. Tick a to-do when it is done. While any are left, \"To do\" near the top of the trip goes straight to the list."
    ]
  },
  {
    heading: "Packing list",
    paragraphs: [
      "Under the to-dos, each trip has a list of things to pack, to tick as they go in the bag. To start from an earlier list, pick the trip under \"Copy from another trip\" and press \"Copy\": it adds the things this trip does not have yet, with none ticked."
    ]
  },
  {
    heading: "Filling in a booking from an email",
    paragraphs: [
      "With your own Gemini key from Google, open \"Fill in from an email\" at the top of the booking form, paste the booking confirmation email, and press \"Read the email\". The form is filled in for you. Check each box, then press \"Save booking\".",
      "To add a key, open Settings. Without a key, type the details into the form yourself.",
      "\"Ask an AI\", at the top of \"Import and export\", writes a request about your trips for any AI. With your Gemini key, press \"Ask Gemini here\": its answer opens rather than filling the page. A file it wrote can be saved with \"Download Gemini's file\", or put straight in with \"Apply Gemini's changes\"; press \"Undo\" to put back what it changed. A screen it built opens in a new tab with \"Open Gemini's page\", and \"Save this page\" keeps it under \"Saved pages\", where you can open, rename or delete it."
    ]
  },
  sharingGuide({ why: 'To plan trips together', ticks: 'Tick the trips to share: the bookings, to-dos and packing list of a trip go with it.', apart: 'Your saved pages are shared only when you tick them.' }),
  {
    heading: "Backups and moving to another device",
    paragraphs: [
      "Open \"Import and export\" and press \"Download backup\" now and then, to keep a spare copy of every trip.",
      "To bring your trips back, or to move them to another phone or computer, choose the backup file under \"Restore a backup\" and press \"Restore backup\".",
      "To have the same trips on your phone and your computer, choose \"Use Google Drive\" in Settings on each and sign in with the same Google account. That choice is for all the apps. If you keep them in a folder instead, choose the folder once in Settings. It is remembered; if the browser needs your OK again, press Open the folder in the notice at the top.",
      "The foot of every page shows the app's version and when it was last updated. Press \"What changed\" there to see what is new, or \"Install\" for how to put the app on your phone or computer. When a new version is ready, a notice at the top says so: press Reload to start using it."
    ]
  },
  {
    heading: "Using Trip planner with Claude",
    paragraphs: [
      "On \"Import and export\", press \"Open Claude\", or press \"Copy prompt for Claude\" and paste it into Claude. Claude reads your booking emails and writes the trip in the import format. Paste its answer into \"Paste to import\" and press \"Import trip\"."
    ]
  }
]

export const TRIP_GUIDE_SECTIONS = GUIDE.map((s) => s.heading)

export function TripGuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Trip planner user guide</h1>
      <p>Trip planner keeps every booking for a trip in one place, day by day, with a countdown to when you go. It is free, needs no account, and works without the internet.</p>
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
