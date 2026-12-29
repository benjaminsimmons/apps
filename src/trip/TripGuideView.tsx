import type { JSX } from 'react'

const GUIDE = [
  {
    heading: "Making a trip",
    paragraphs: [
      "Choose \"New trip\" in the menu, give the trip a name, pick its first and last day, and press \"Make trip\".",
      "Your trips are listed in the menu with how many days are left before each one, such as 12d. \"Now\" means you are on it, and \"Done\" means it is over.",
      "To change a trip's name or dates, or to delete it, open the trip and choose \"Trip options\" at the bottom."
    ]
  },
  {
    heading: "Adding bookings",
    paragraphs: [
      "Open a trip and press \"Add booking\". Choose the type (flight, stay, train, car, activity or other), give it a title such as \"Flight to Lisbon\", and pick the day. Add the time, place and booking reference if you have them.",
      "Each day of the trip shows its bookings in time order. Bookings with no time come first, as \"Any time\".",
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
    heading: "To do",
    paragraphs: [
      "Each trip has its own to-do list at the bottom of its page, for things like ordering currency or renewing a passport. Tick a to-do when it is done."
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
  {
    heading: "Sharing with someone",
    paragraphs: [
      "To plan trips together, save your trips in Google Drive (Settings, \"Use Google Drive\"), then type the other person's Google address under \"Share with someone\" in Settings and press \"Share\". Google emails them a link. They see every trip, and your saved pages, not just one trip.",
      "They open the link, sign in to Google Drive in the app with their own account, press \"Accept\" and choose the one file Google shows them. Their trips are then shared back with you the same way: open the link in Google's email to you and press \"Accept\" too.",
      "From then on each of you sees the other's changes within a minute while the app is open, and straight away when you press \"Sync now\". If you both change the same thing, the most recent change wins. A trip one of you deletes goes for both. They can never change your file in Drive, only their own. Press \"Stop sharing\" beside their address to end it both ways. Stopping never takes back what is already shared: what each of you already has stays in your own file, and anyone else you share with sees it too. If they stop sharing, the app notices within two minutes while it is open, ends it on your side too, and shows a note with OK. Each app is shared on its own."
    ]
  },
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
