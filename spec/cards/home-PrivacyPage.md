# home PrivacyPage.tsx

**File:** `src/home/PrivacyPage.tsx`
**Tests:** `tests/home-PrivacyPage.test.tsx`
**Depends on:** none

## Purpose
The privacy page for every app here, in plain words.

## Interface
```ts
import type { JSX } from 'react'

export function PrivacyPage(): JSX.Element
```

## Rules
- **top-bar**: before the `<main>`, a `<header className="topbar">` holding only `<a className="brand" href="#/">` reading `Apps`, the same bar as Planner's (see `spec/design/DESIGN.md`, Layout: app list and Privacy). The component returns the header and the main together in a fragment (`<>…</>`).
- **heading**: a `<main id="main" className="page" tabIndex={-1}>` (so dismissing a notice can hand it the keyboard) holding a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Privacy`, and a link `Back to all apps` with `href` `'#/'`.
- **sections**: each `<h2>` sits in its own `<section>`, followed by its `<p>`s. The text is exactly this, in order (one `<p>` per line):
  What we collect:
    - We collect nothing. There are no accounts, no tracking, and no advertising.
  Where your data is:
    - Your data lives in your browser, in a folder you choose, or in your own Google Drive. We cannot see it. Files you attach to tasks in Planner go in a Planner attachments folder in your own Drive or the folder you chose. In Google Drive, the apps can open only the files they made there.
  Google:
    - If you use Google Drive, your data and your Gemini key are kept in your own Drive. The key is in a hidden settings file there. When you save a key you can untick "Keep the key after this visit": it is then used only until you close or reload the page, and saved in neither place.
    - If you add a Gemini key, an app sends a request to Google only when you press one of its Gemini buttons. Planner sends the task you ask about: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps, and, if you tick "Use the whole list", the names and steps of the other tasks still to do in that list. On Change in bulk, Planner sends your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders. Trip planner sends the email you paste. Menu planner sends what you write or ask it to read, the names of your meals, shops and this week's food, your food preferences, and today's date; to write a recipe it also sends that meal's ingredients, and when you change meals in bulk it sends every meal with its ingredients and recipe. To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences, and Gemini searches Google with them to find real places. Exercise planner sends what you write, the names of your exercises and exercise types with what each counts, and the plan you ask it to change. Each request and its answer are also kept in this browser, with their token counts, on the AI usage page linked at the foot of every page. That log is never sent anywhere, and "Clear the log" removes it.
    - In Trip planner, Menu planner and Exercise planner, the "Ask an AI" panel on Import and export sends a request to Google only when you press "Ask Gemini here" or "Improve my wording with Gemini". It sends what you wrote and the parts you left ticked: in Trip planner your trips, bookings and to-dos, in Menu planner your food preferences, meals and this week, in Exercise planner your plans, exercises and the last four weeks of logs.
    - Speaking best-before dates in Menu planner uses your browser's own speech recognition. Chrome sends the sound to Google to turn it into words. Google's own privacy terms apply to all of this.
    - If you share Menu planner with someone, Google Drive shares your meals file with them as Viewer, so they can read it but never change it, and Google emails them a link. Accepting opens Google's file picker, which lets their copy of the app read that one file. Accepting also shares their meals file back with you as Viewer, and Google emails you. "Stop sharing" in Settings takes their access away and stops the app reading their file. If they stop sharing, your app takes their access to your file away by itself.
  Claude:
    - If you ask Claude to use the apps, Anthropic's terms apply to what Claude reads. With Coding with AI on in Planner, the runner on your computer gives the agent working on a task its notes, steps and attached files; Anthropic's terms apply to what Claude is given, and Google's to Gemini.
    - "Open in Claude" in the "Ask an AI" panel opens claude.ai with your request and the parts you left ticked written into the web address, so they reach Claude when that page opens. "Copy prompt" only copies it to your clipboard.
  Removing your data:
    - Clear this site's data in your browser settings. This removes everything kept in the browser, including your Gemini key there.
    - Delete the apps' files from your folder or Google Drive: planner.json, trip.json, menu.json and exercise.json, and any file whose name ends in .unreadable.json. In Google Drive they are named with your address, such as you@gmail.com-menu-planner.json, beside sharing.json, which lists who you share with; the test version's files start with "test-". Files you attached to tasks are in the Planner attachments folder (test-Planner attachments in the test version): delete it to remove them, and empty Google Drive's Bin to remove them for good. Deleting a task leaves its files there.
    - To remove the Gemini key from your Drive, press "Remove key" in Settings while you use Google Drive, on every device that has it: a device that still has the key puts it back in Drive the next time it opens the apps. To remove the hidden settings file itself, open Google Drive's settings, choose Manage apps, then beside this app choose Options and Delete hidden app data.
- **no-trackers**: the page contains no `<img>`, `<script>` or `<iframe>`.
- **runner-sends**: the Claude section says what the runner gives an agent working on a task ("Build queue: the runner gives Claude every file attached to a task when it writes the cards").
- **takeaways**: the Gemini paragraph in "Google" says, after the Menu planner sentence on changing meals in bulk, exactly: `To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences.` ("Menu planner: ask Gemini for takeaways nearby").

## Out of scope
Cookie banners (there are no cookies).

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
          <p>If you add a Gemini key, an app sends a request to Google only when you press one of its Gemini buttons. Planner sends the task you ask about: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps, and, if you tick "Use the whole list", the names and steps of the other tasks still to do in that list. On Change in bulk, Planner sends your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders. Trip planner sends the email you paste. Menu planner sends what you write or ask it to read, the names of your meals, shops and this week's food, your food preferences, and today's date; to write a recipe it also sends that meal's ingredients, and when you change meals in bulk it sends every meal with its ingredients and recipe. To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences. Exercise planner sends what you write, the names of your exercises and exercise types with what each counts, and the plan you ask it to change. Each request and its answer are also kept in this browser, with their token counts, on the AI usage page linked at the foot of every page. That log is never sent anywhere, and "Clear the log" removes it.</p>
=======
          <p>If you add a Gemini key, an app sends a request to Google only when you press one of its Gemini buttons. Planner sends the task you ask about: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps, and, if you tick "Use the whole list", the names and steps of the other tasks still to do in that list. On Change in bulk, Planner sends your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders. Trip planner sends the email you paste. Menu planner sends what you write or ask it to read, the names of your meals, shops and this week's food, your food preferences, and today's date; to write a recipe it also sends that meal's ingredients, and when you change meals in bulk it sends every meal with its ingredients and recipe. To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences, and Gemini searches Google with them to find real places. Exercise planner sends what you write, the names of your exercises and exercise types with what each counts, and the plan you ask it to change. Each request and its answer are also kept in this browser, with their token counts, on the AI usage page linked at the foot of every page. That log is never sent anywhere, and "Clear the log" removes it.</p>
>>>>>>> REPLACE
```
