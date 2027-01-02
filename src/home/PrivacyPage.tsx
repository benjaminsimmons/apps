import type { JSX } from 'react'

export function PrivacyPage(): JSX.Element {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Apps</a>
      </header>
      <main id="main" className="page" tabIndex={-1}>
        <section aria-labelledby="view-title">
          <h1 id="view-title">Privacy</h1>
          <p>
            <a href="#/">Back to all apps</a>
          </p>
        </section>
        <section>
          <h2>What we collect</h2>
          <p>We collect nothing. There are no accounts, no tracking, and no advertising.</p>
        </section>
        <section>
          <h2>Where your data is</h2>
          <p>Your data lives in your browser, in a folder you choose, or in your own Google Drive. With a folder or Google Drive, each device you use also keeps a copy in its browser, so the apps work offline. We cannot see it. Files you attach to tasks in Planner go in a Planner attachments folder in your own Drive or the folder you chose. In Google Drive, the apps can open only the files they made there, and a shared file you choose when you accept.</p>
        </section>
        <section>
          <h2>Google</h2>
          <p>If you use Google Drive, your data and your Gemini key are kept in your own Drive. The key is in a hidden settings file there. When you save a key you can untick "Keep the key after this visit": it is then used only until you close or reload the page or go to another app, and saved in neither place.</p>
          <p>So the app can renew your Google Drive sign-in by itself, your browser keeps the address of the Google account you use, and sends it to Google's sign-in page when it renews. It is forgotten when you stop using Google Drive.</p>
          <p>If you add a Gemini key, an app sends a request to Google only when you press one of its Gemini buttons. Planner sends the task you ask about: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps, and, if you tick "Use the whole list", the names and steps of the other tasks still to do in that list. On Change in bulk, Planner sends your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, but not attachment folders. App Builder sends the same details of a task when you ask it to draft a spec card or check that the task is ready, and the check sends the task's images and attached files too. Its branch review sends what the branch changes, read from GitHub, with the task's name, notes and "Done when". Trip planner sends the email you paste. Menu planner sends what you write or ask it to read, a photo of a receipt included, the names of your meals, freezer snacks, shops and the food in the week you chose, which meals you plan each day, your food preferences, and today's date; to write a recipe it also sends that meal's ingredients, how many it feeds and its minutes, or that freezer snack's ingredients, whether it is a snack or a dessert, and portions in a batch, to estimate a meal's nutrition it sends that meal's ingredients, recipe and how many it feeds, and when you change meals in bulk it sends every meal with its ingredients and recipe. To suggest takeaways nearby, Menu planner sends where you are (what you typed, or the position your browser gave when you pressed "Use my location"), what you feel like and your food preferences, and Gemini searches Google with them to find real places. Exercise planner sends what you write, the names of your exercises and exercise types with what each counts, and the plan you ask it to change. Each request and its answer are also kept in this browser, with their token counts, on the AI usage page linked at the foot of every page. That log is never sent anywhere, and "Clear the log" removes it.</p>
          <p>In Trip planner, Menu planner and Exercise planner, the "Ask an AI" panel on Import and export sends a request to Google only when you press "Ask Gemini here" or "Improve my wording with Gemini". It sends what you wrote and the parts you left ticked: in Trip planner your trips, bookings, to-dos and packing lists, in Menu planner your food preferences, meals, this week with which meals you plan each day, and freezer snacks, in Exercise planner your plans, exercises and the last four weeks of logs.</p>
          <p>"Add to Google Calendar" in Planner opens Google Calendar with that task's name, reminder time and repeat written into the web address. Its notes are not sent, and nothing is added until you save it there.</p>
          <p>Speaking tasks in Planner, or best-before dates in Menu planner, uses your browser's own speech recognition. Chrome sends the sound to Google to turn it into words. Google's own privacy terms apply to all of this.</p>
          <p>If you share part of Planner, Menu planner, Exercise planner, Trip planner or Retirement planner with someone, the app makes a separate file in your Google Drive holding only what you ticked for them. Google Drive shares that one file with them as Viewer, so they can read it but never change it, and Google emails them a link. Accepting opens Google's file picker, which lets their copy of the app read that file. It also makes a file for you in their Drive, with their copy of what you shared, their changes to it and anything of their own they tick, and Google emails you. If one of you decides on the other's changes, the file says which were accepted or refused. "Stop sharing" in Settings takes their access away and stops the app reading their file. What they already have stays in their own app, and they can pass it on. If they stop sharing, your app takes their access to your file away by itself. A Menu planner shared before you could choose what to share goes on giving that person the whole file until you change what they get.</p>
        </section>
        <section>
          <h2>Claude</h2>
          <p>If you fill in "Claude in the cloud" in Planner's Settings, Planner reads the file planner-cloud.json from the GitHub repository you name, with the token you give. That file is a copy of all your tasks and notes, which Claude puts there, so keep the repository private; GitHub's own privacy terms apply to it. The token is kept in this browser only, and sent only to GitHub. Press Remove there to forget it.</p>
          <p>If you ask Claude to use the apps, Anthropic's terms apply to what Claude reads. With Coding with AI on in App Builder, the runner on your computer gives the agent working on a task its notes, steps and attached files; Anthropic's terms apply to what Claude is given, and Google's to Gemini. It also gives Gemini pictures and outlines of the pages of each new build, holding made-up tasks only, and saves the pictures in your Google Drive.</p>
          <p>"Post as a GitHub issue" in App Builder sends GitHub the task's work order, notes, spec cards and your decisions, with a token you paste for that one post, which is never saved. Anyone who can read the repository's issues can read them.</p>
          <p>"Open in Claude" in the "Ask an AI" panel opens claude.ai with your request and the parts you left ticked written into the web address, so they reach Claude when that page opens. "Copy prompt" only copies it to your clipboard.</p>
        </section>
        <section>
          <h2>Removing your data</h2>
          <p>Clear this site's data in your browser settings. This removes everything kept in the browser, including your Gemini key there.</p>
          <p>Delete the apps' files from your folder or Google Drive: planner.json, trip.json, menu.json, exercise.json and retirement.json (budget.json if you used it as Budget planner), any file with planner-finished-work in its name (the documents of finished AI work, one file for each task; deleting a task leaves its file there), and any file whose name ends in .unreadable.json. In Google Drive they are named with your address, such as you@gmail.com-menu-planner.json, beside sharing.json, which lists who you share with and what each gets, and any file with -for- and someone's address in its name, which is what you share with that person; the test version's files start with "test-". Files you attached to tasks are in the Planner attachments folder (test-Planner attachments in the test version): delete it to remove them, and empty Google Drive's Bin to remove them for good. Deleting a task leaves its files there. Pictures of each build's pages are in the Claude folder, under walkthroughs.</p>
          <p>Delete the agents' copies too, if you made them: the files whose names end in planner-claude.json, planner-qwen.json and planner-gemini.json. If you set up "Claude in the cloud", delete its GitHub repository, since the repository's history keeps older copies, and delete the token in GitHub's settings.</p>
          <p>To remove the Gemini key from your Drive, press "Remove key" in Settings while you use Google Drive, on every device that has it: a device that still has the key puts it back in Drive the next time it opens the apps. To remove the hidden settings file itself, open Google Drive's settings, choose Manage apps, then beside this app choose Options and Delete hidden app data.</p>
        </section>
      </main>
    </>
  )
}
