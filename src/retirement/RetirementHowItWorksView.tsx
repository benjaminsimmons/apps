import type { JSX } from 'react'
import { PENSION_RATES_FROM } from './agePension.ts'
import { TAX_YEAR } from './tax.ts'

const HOW = [
  { heading: 'How the answer is worked out', paragraphs: [
    'The app lives your plan a month at a time, from now until the last age you chose. Each month, take-home pay comes in, spending goes out, and what is left is saved or what is missing is taken from savings. Then everything grows a little.',
    'It keeps two kinds of money apart: money you can use, and super that is still locked. Spending comes out of savings first, then out of super once it has unlocked. A plan works when the money you can use never runs out. The answer is the lowest pay that works, rounded up to the next $100.',
    'Super unlocks at 60 if you have stopped work, or when you stop after that, and at 65 whatever you do. Until then only what employers pay goes into it; everything you save yourself stays outside.',
    'With a partner, all the money is shared. Each of you is taxed on your own pay, with all of one person\'s jobs added together, each super unlocks at its owner\'s age, and the money has to last until the younger one reaches the last age. Spending does not drop when one of you dies.',
    'For each band of pay, the app looks for the first month you could stop work with the money lasting. Extras are worked out the same way, added on top of your spending every year from now to the age you say they stop, or to the end. Your pay and savings cover them until 60, then super does once other savings are used up, so your pay has to leave enough super for both.',
  ] },
  { heading: 'What it assumes', paragraphs: [
    'Everything is in today\'s dollars. Your pay and spending rise with prices, and so do the tax bands. Growth is counted after inflation, so 5% interest with prices rising 2.5% is worth about 2.4%.',
    'Savings outside super earn the interest rate you give. That interest is taxed each year on top of pay, at each person\'s own rate, shared equally by a couple. Super grows at its own rate, which is already after the fees and tax inside it. The rates are only a starting point: banks change theirs, and super can fall as well as rise.',
    'Tax is for an Australian resident at the ' + TAX_YEAR + ' rates: income tax, the low income tax offset and the 2% Medicare levy. It leaves out deductions, other offsets, the Medicare levy surcharge, study loans, family payments and tax cuts still to come.',
    'Employer super is paid on top of your pay, up to the ' + TAX_YEAR + ' limit, and loses 15% tax on the way in. If your pay is quoted with super included, take the super off first. Super cannot be used before 60.',
    'It leaves out debts, and your home unless you count money from it.',
  ] },
  { heading: 'How the Age Pension is counted', paragraphs: [
    'If you count it, each of you can get it from 67, worked out again every month from what you have left. The app uses the full rates, the assets test and the income test on the Services Australia website from ' + PENSION_RATES_FROM + ', and takes whichever test gives less. It assumes those rules stay the same and keep up with prices; governments can change them.',
    'Your assets are your savings, and the super of each of you who has reached 67. Before that, super is left out, as long as the fund is not paying a regular pension from it; the app assumes you take out only what you need. If one of you starts a regular pension from super before 67, it counts straight away, and the other could get less than the app shows. Your income is any pay, plus what the rules take your savings and super to earn. The answer always shows the pay you would need without it too.',
    'It leaves out the value of cars, contents and other property, which would lower it, and the Work Bonus and Rent Assistance, which would raise it. It assumes you meet the residence rules, and counts no tax on it.',
  ] },
  { heading: 'How money from your house is counted', paragraphs: [
    'If you sell and buy something cheaper, what you keep goes into your savings at the age you give, with no tax on it. Borrowed money is added to what you can spend. In both cases, any of it still in savings counts for the Age Pension, and the home you live in does not.',
    'What you borrow is paid back when the house is sold, so there are no repayments in the plan. Interest is added every month, and what you owe is shown in today\'s dollars, so it can seem to shrink if prices rise faster than the interest rate.',
    'The government\'s Home Equity Access Scheme starts at Age Pension age and limits what you can borrow, and private lenders have their own limits. The app does not check them, and leaves out fees.',
  ] },
  { heading: 'What it is not', paragraphs: [
    'It is an estimate for comparing plans, not financial advice. For decisions about your own money, talk to a licensed adviser. "Check the calculations" in the menu lists every rate and formula, and adds up each year of a plan.',
  ] },
  { heading: 'Where your scenarios are kept', paragraphs: [
    'In this browser on this device, unless you choose a folder or Google Drive in Settings. There is no Retirement planner server and no account. In Google Drive the file is named with your Google address, such as you@gmail.com-retirement-planner.json.',
    'With a folder or Google Drive, each device also keeps its own copy, saves to it first and syncs by itself when it can.',
    'When you share with someone, each of you keeps your own file in your own Google Drive. Each app reads the other person\'s file, merges any newer changes into yours and saves them, so both files end up the same. A small file in your own Drive, sharing.json, lists who you share each app with, and anyone who stopped sharing until you press OK on the note about it. If the other person\'s file cannot be found on checks about a minute apart, they have stopped sharing, so the app takes their access to your file away too. Nothing is kept anywhere else.',
  ] },
  { heading: 'Who can see your numbers', paragraphs: [
    'Only you, anyone who can use your device, your folder or your Google account, and anyone you share with. What someone already has from you stays in their file after you stop sharing, and anyone they share with sees it too. Every sum is done on your device. This app has no AI features and sends your numbers nowhere else.',
  ] },
]

export function RetirementHowItWorksView(): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">How it works</h1>
      {HOW.map((s) => <div key={s.heading}><h2>{s.heading}</h2>{s.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>)}
    </section>
  )
}
