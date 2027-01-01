import { test, expect, type Page } from '@playwright/test'
import { addAgentTask, readJson, reviewedWork, useFolder } from './planner-agent-helpers.ts'

// "Planner: build reviews open as a short, structured page". Made up, in the shape the runner asks for.
const body = `## Summary
You can add a photo or screenshot to a task. Planner shrinks it to fit and shows it to you before it is added.

## Recommendation
Approve: every check passed.

## Check before you answer
- An image cannot be removed yet.
- It looks like a plain file picker, not a button.
- Adding from an iPhone's photos is not tested.

## What was built
- \`src/shared/imageFit.ts\`: tries smaller sizes until the image fits.
- \`src/planner/AddImageButton.tsx\`: chooses, shows and adds an image.

## Details
The picture is made smaller **on your device**.

| Check | Result |
|---|---|
| A large photo | Under 80 KB |`
const walkthrough = `## What to open
Open any task.

## What to do
1. Go to the end of its details.
2. Choose a photo under **Add image**.
3. Press **Add to task**.

## What you should see
- The image under Screenshots.

Cards checked: planner-AddImageButton`
const work = { ...reviewedWork, documents: [{ ...reviewedWork.documents[0], body }, { ...reviewedWork.documents[1], body: walkthrough }] }

async function openReview(page: Page) {
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add image button in Task details', work })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/waiting')
  const item = page.getByRole('article', { name: 'Add image button in Task details' })
  await expect(item.getByText('Reviewer suggests: approve')).toBeVisible()
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/waiting-${page.viewportSize()?.width}.png` })
  await item.getByRole('link', { name: 'Review: Add image button in Task details' }).click()
  await expect(page.getByRole('region', { name: 'Summary' })).toBeVisible()
}

for (const width of [390, 1280]) {
  test(`a build review is laid out ${width === 390 ? 'on a phone' : 'in two columns on a computer'}, nothing runs off the side, and the answers stay in reach`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await useFolder(page)
    await openReview(page)
    await expect(page.getByRole('button', { name: 'Approve' })).toBeInViewport()
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/review-${width}.png`, fullPage: true })
    await expect(page.getByText('Under 80 KB')).toHaveCount(0)
    await page.getByRole('button', { name: /Full review, line by line/ }).click()
    await expect(page.getByRole('cell', { name: 'Under 80 KB' })).toBeVisible()
    await expect(page.getByText('##')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    await expect(page.getByRole('button', { name: 'Approve' })).toBeInViewport()
    const tops = await Promise.all(['Summary', 'Try it'].map(async (name) => (await page.getByRole('region', { name }).boundingBox())!.y))
    expect(Math.abs(tops[0] - tops[1]) < 2).toBe(width === 1280)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/full-${width}.png`, fullPage: true })
  })
}

test('a comment on a point and one on the whole build go back with Send back', async ({ page }) => {
  await useFolder(page)
  await openReview(page)
  await page.getByRole('button', { name: 'Comment on “An image cannot be removed yet.”' }).click()
  await page.getByRole('textbox', { name: /^Your comment on/ }).fill('Add a Remove button.')
  await page.getByRole('button', { name: 'Save comment' }).click()
  await page.getByLabel('Anything else to change').fill('Make the picker a button.')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/send-back.png`, fullPage: true })
  await page.getByRole('button', { name: 'Send back with 2 comments' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Waiting for you' })).toBeVisible()
  await expect.poll(async () => (await readJson(page, 'planner.json')).tasks.find((t: { id: string }) => t.id === 'a')?.decisions?.[0]).toMatchObject({
    answer: 'send back', comments: [{ line: 8, text: '- An image cannot be removed yet.', comment: 'Add a Remove button.' }, { line: 0, text: '', comment: 'Make the picker a button.' }],
  })
})

test('the review after a build was sent back opens with what was asked for, each point done or not, and its steps to try', async ({ page }) => {
  const at = '2027-03-06T10:0'
  const again = `## What you asked for
- Done: a Remove button on each image.
- Not done: bigger pictures, because they would not fit on a phone.

## What changed
Each image has a Remove button.

${body}`
  const sent = { ...work, documents: [...work.documents,
    { ...work.documents[1], round: 2, body: walkthrough.replace('Press **Add to task**.', 'Press **Remove**.') + '\n\n## Screenshots\nGemini followed 5 of 5 lines on the screens, with a screenshot of each.\nhttps://drive.google.com/drive/folders/made-up', submittedAt: at + '2:00.000Z' },
    { ...work.documents[0], round: 2, body: again, submittedAt: at + '3:00.000Z' }],
  steps: [...work.steps, { role: 'fix', agent: 'claude', attempts: 1, minutes: 1, result: 'passed', at: at + '1:00.000Z' }],
  checks: [...work.checks, { name: 'on the test site', passed: true, at: at + '4:00.000Z', output: 'test build 2' }] }
  await useFolder(page)
  await addAgentTask(page, 'planner-claude.json', { id: 'a', title: 'Add image button in Task details', work: sent })
  await page.getByRole('button', { name: 'Sync now' }).click()
  await page.goto('./builder/#/builder/waiting')
  await page.getByRole('link', { name: 'Review: Add image button in Task details' }).click()
  const asked = page.getByRole('region', { name: 'What you asked for' })
  await expect(asked.getByRole('listitem')).toHaveCount(2)
  await expect(asked).toContainText('Done a Remove button on each image.')
  await expect(asked).toContainText('Not done bigger pictures')
  await expect(page.getByRole('region', { name: 'Try it' })).toContainText('Press Remove.')
  await expect(page.getByRole('link', { name: 'Open the screenshots in Google Drive' })).toHaveAttribute('href', 'https://drive.google.com/drive/folders/made-up')
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/again.png`, fullPage: true })
})
