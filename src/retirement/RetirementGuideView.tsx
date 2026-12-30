import { sharingGuide } from '../shared/sharingGuide.ts'
import type { JSX } from 'react'

const GUIDE = [
  { heading: 'Work out what to earn', paragraphs: [
    'On New plan, enter your age, the age you want to retire, your super balance, your other savings, what you spend a year until you retire, and what you plan to spend a year after that. The answer shows as you type: what you need to earn a year, before tax, every year until then. It stays at the top of the page while you change the numbers; press "See why" there to go to the full answer.',
    'If you like, open "What you earn now" and add every job you have. The app adds them together and says when you could retire on what you already earn.',
    'For the interest on your other savings, enter the rate your bank advertises. The app takes off tax and inflation for you, and says what is left.',
    'Use today\'s dollars for everything. The app allows for prices rising, so there is no need to guess what things will cost later.',
    'Under "Assumptions you can change" you can change how fast super grows, the age your money lasts to, and what employers pay into super.',
  ] },
  { heading: 'Count the Age Pension', paragraphs: [
    'Under "Age Pension from 67", choose whether you own your home, or leave the pension out. The app works out how much you could get as your savings and super go down, and "How it plays out" shows when it starts and, with a partner, when you are both old enough for it. The pay you would need without it is always shown under the answer.',
  ] },
  { heading: 'Use money from your house', paragraphs: [
    'Open "Money from your house" and say whether you would sell and buy something cheaper, borrow once, or borrow some every year. Enter the amount in today\'s dollars and your age when you get it. The pay you would need without it is always shown under the answer.',
    'For a loan, enter the interest rate. "How it plays out" shows what you owe as it grows. The app does not know what your home is worth or how much a lender would let you borrow, so check both.',
  ] },
  { heading: 'Set your own defaults', paragraphs: [
    'In Settings, under "Defaults for new plans", choose the inflation, bank interest and super growth that every new plan starts with. Inflation starts at 2.5% until you change it. Each plan keeps its own figures, so changing a default never changes a scenario you have saved.',
  ] },
  { heading: 'Plan with a spouse or partner', paragraphs: [
    'Tick "Include my spouse or partner" and enter their age, when they stop work, their super and their other savings. Add each of their jobs as its own income, for example two part-time jobs. Spending is then for both of you.',
    'The answer is still what you need to earn, now allowing for everything they bring, and shows the two pays added together.',
  ] },
  { heading: 'Spend different amounts at different ages', paragraphs: [
    'Press "Add a change in spending" to give an age when your retirement spending changes, as many times as you like: for example 100,000 a year until 65, then 80,000 until 80, then 60,000. The ages are yours, not your partner\'s. The last amount runs to the end of the plan.',
    '"How it plays out" shows what you have left each time it changes.',
  ] },
  { heading: 'Add extras', paragraphs: [
    'Open "Extras, such as holidays" and put things you would like but could do without under "Extras a year", such as 20,000 for holidays. They are added on top of your spending every year, now and in retirement. Put an age under "Extras until age" if they will stop, such as 75.',
    'The answer shows the pay you need with the extras, and when you could retire on what you earn now. It also shows how long the money would last if your pay covered them only until 60 and super paid for them after that.',
    '"What the extras cost" adds them up from now until they stop, shares that over the years you work, and shows how much of the extra pay goes in tax.',
    'Tick "Show everything below with extras" to see the rest of the page with them included.',
  ] },
  { heading: 'See your savings and super by age', paragraphs: [
    'The chart above "How it plays out" has a line for your savings outside super, one for your super and, with a partner, one for theirs. Slide "At age" under it, or touch the chart, to read the amounts at any age. They are in today\'s dollars.',
  ] },
  { heading: 'Try a few bad years', paragraphs: [
    'Real returns go up and down. Under "If investments do badly for a few years", choose how many bad years, whether they come just before or just after you stop work, and what super does in each. The app says whether the money would still last on the same pay and, if not, when it would run out, when you could retire instead, and the pay that would cover it.',
  ] },
  { heading: 'Retire before 60', paragraphs: [
    'Super is locked until 60, so if you stop earlier you pay for those years yourself, from money you can use: other savings, and what you save from your pay. The pay the app gives allows for this.',
    '"How it plays out" shows your savings and each super balance, and whether it is locked, now, when each of you stops work, when each super unlocks, and at the end.',
  ] },
  { heading: 'See what earning more or less does', paragraphs: [
    '"If you earn more or less" lists pay above and below the answer, with the age each would let you retire and how much earlier or later that is than your target. Your partner\'s pay stays the same. Choose how far apart the amounts are with "Show pay in steps of".',
  ] },
  { heading: 'Save, change and compare scenarios', paragraphs: [
    'Give the plan a name and press "Save scenario". Scenarios lists each one with the pay it needs, so you can compare them side by side.',
    'To change one, press Edit, change its numbers or name, then press "Save changes". To keep the old one as well, press "Save as a new scenario". A line says when you have changes that are not saved yet.',
  ] },
  { heading: 'Check the sums', paragraphs: [
    '"Check the calculations" in the menu lists the tax rates, pension rates and formulas the app uses, with links to the official pages. Choose a scenario to see its own numbers in the formulas, and every year of it added up.',
  ] },
  sharingGuide({
    why: 'To plan together with your partner, or show someone your plans', ticks: 'Tick the scenarios to share. They see all the numbers in a scenario you share, such as ages, savings and pay.', apart: 'Your defaults for new plans are shared only when you tick them.',
  }),
  { heading: 'Export, back up and use other devices', paragraphs: [
    '"Export to a spreadsheet" downloads every scenario and its answer for Excel, Numbers or Google Sheets. "Download backup" on Import and export makes a file this app can restore.',
    'To have the same scenarios on your phone and your computer, choose "Use Google Drive" in Settings on each and sign in with the same Google account. That choice is for all the apps. The app works with no internet, and syncs when it is back.',
  ] },
]

export function RetirementGuideView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Retirement planner user guide</h1>
      {GUIDE.map((s) => <div key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>)}
    </section>
  )
}
