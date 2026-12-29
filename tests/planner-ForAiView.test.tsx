// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ForAiView, PAGES } from '../src/planner/ForAiView.tsx'
import { CSV_HEADER } from '../src/planner/transfer.ts'

const url = 'https://example.test/apps/'
describe('ForAiView', () => {
  it('heading', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Planner: notes for AI assistants' }).id).toBe('view-title')
    expect(screen.getByText(/^This page tells an AI assistant how to use Planner/).textContent).toContain('Do not change settings unless the person asks.')
  })
  it('pages', () => {
    expect(PAGES).toEqual([
      { view: 'my-day', name: 'My Day' }, { view: 'important', name: 'Important' }, { view: 'planned', name: 'Planned' },
      { view: 'summary', name: 'Summary (plain text)' }, { view: 'transfer', name: 'Import and export' }, { view: 'settings', name: 'Settings' },
      { view: 'guide', name: 'Guide' }, { view: 'how-it-works', name: 'How it works' },
      { view: 'focus', name: 'Focus plans (when planning extras are on)' },
      { view: 'sprint-pick', name: 'Plan a sprint (add /<plan id> for one plan)' },
      { view: 'bulk', name: 'Change in bulk (with a Gemini key)' },
      { view: 'agents', name: 'Agents' },
    ])
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('link', { name: 'Summary (plain text)' }).getAttribute('href')).toBe(url + '#/planner/summary')
    expect(screen.getAllByRole('link')).toHaveLength(20)
    expect(screen.getByText('To search, open ' + url + '#/planner/search?q= followed by the words.')).toBeTruthy()
  })
  it('bulk-page', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('link', { name: 'Change in bulk (with a Gemini key)' }).getAttribute('href')).toBe(url + '#/planner/bulk')
    const search = screen.getByText(/^To search, open /)
    expect(search.nextElementSibling?.tagName).toBe('P')
    expect(search.nextElementSibling?.textContent).toBe('To change many tasks or lists at once from a request in plain words, open Change in bulk. It works only when the person has saved their own Gemini key in Settings. Type the request in the "What should change?" box and press Ask Gemini. Nothing changes yet: Gemini\'s suggested changes are listed with tick boxes, and deletions start unticked. Untick any change the person does not want, then press Make these changes. Undo puts the last bulk change back.')
  })
  it('select-page ("Copy sprint planning layout and method for working through a list or search results to select items then allow actions on selected tasks"): after the Change in bulk paragraph, one on Select without Gemini: the three groups and Set field', () => {
    render(<ForAiView appUrl={url} />)
    const bulk = screen.getByText(/^To change many tasks or lists at once from a request in plain words/)
    expect(bulk.nextElementSibling?.tagName).toBe('P')
    expect(bulk.nextElementSibling?.textContent).toBe("To change several tasks at once without Gemini, press Select tasks in a list's List options, or Select on Advanced search (#/planner/advanced-search). Each task starts under Not decided: press its Select button (named Select: and the task's title) to put it under Selected, or Leave out to put it under Not selected; Select all selects every task not yet decided. Then press Complete, Add to My Day, Move or Delete, or set one field on every selected task: choose the field in the Field box, choose or type its value in the box named after the field (a blank box clears it), and press Set field. The fields are Due date, Starred, Waiting for you and the custom fields, with Priority, Focus plan and Size when the planning extras are on. Do this only when the person asks.")
    expect(bulk.nextElementSibling?.querySelector('a')).toBeNull()
  })
  it('advanced-link ("Filtering and searching should be combined and available on each list and an easy way to do advanced searching called rather than pressing enter in search box"): after the Select paragraph, one on opening Advanced search with words and lists in the address', () => {
    render(<ForAiView appUrl={url} />)
    const select = screen.getByText(/^To change several tasks at once without Gemini/)
    expect(select.nextElementSibling?.tagName).toBe('P')
    expect(select.nextElementSibling?.textContent).toBe('To open Advanced search with a search already started, open ' + url + '#/planner/advanced-search?q= followed by the words, and add &lists= and list ids separated by commas to search only those lists; leave either out. It starts with the conditions Title or notes contains the words and List is any of those lists, which can be changed on the page like any others.')
    expect(select.nextElementSibling?.querySelector('a')).toBeNull()
  })
  it('adding', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Adding tasks' })).toBeTruthy()
    expect(screen.getByText(/^Open Import and export, paste the tasks into the "Tasks to import" box/)).toBeTruthy()
    expect(screen.getByText(/on My Day, Important, Planned or any list and press Enter; choose Repeat beside it first for a repeating task\. To give a task a size or token amounts on screen, the person must first tick "Show areas, priorities and Focus plans" in Settings; then Size, Tokens \(estimate\) and Tokens \(actual\) appear in the task's details\. Tokens can be typed as 200k or 1\.5M\.$/)).toBeTruthy()
  })
  it('paste-format', () => {
    const { container } = render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'Paste format' })).toBeTruthy()
    expect(container.querySelector('pre')?.textContent?.trim()).toBe(
      'Title,List,Due,Notes,Important,Done\nPay the water bill,Home,2027-03-14,Check the amount first,yes,no\nBook a dentist visit,Health,,,no,no',
    )
  })
  it('export-format', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByText(/^Download backup saves a JSON file/).textContent).toContain(CSV_HEADER.join(', ') + '.')
    expect(screen.getByText(/^Export this list/).textContent).toBe("Export this list, in a list's List options, saves a backup file of that list alone, named planner-list-<name>-<day>.json: the list, every task in it (done ones too) with notes, steps and field values, its area, the focus plans its tasks use and the custom fields, with settings left plain. On a phone it opens the share sheet instead of downloading, unless documents of finished AI work must be read first. Restoring it adds the list and its tasks to another Planner.")
  })
  it('file-fields', () => {
    render(<ForAiView appUrl={url} />)
    const blocks: [string, string][] = [
      ['Order, Done when, size and tokens', "A task in the backup file can also have rank, a number that sets its place in its list (lower comes first; the person sets it on a list page by dragging a task onto another, or with the up and down buttons if Settings shows them); doneWhen, the \"Done when\" text in task details; estimate, its size, which is H (more than four hours), M (one to four hours) or L (under an hour); tokenEstimate, the AI tokens it is expected to use; and tokensActual, the AI tokens it really used; specCards, the names of its spec cards in spec/cards/, one per line, and branch, the git branch its work is on, which link into the GitHub repository in settings.repo (owner/name for GitHub, or dev.azure.com/<organisation>/<project>/_git/<repository> for Azure DevOps); and importantRank, its place in Important (set there by dragging), which is separate from its place in its own list. Both token fields are whole numbers of 0 or more, such as 200000. A task can also have waiting: plan when a plan waits for the person to approve it, build when a build waits for them to check it; left out when nothing waits. The person answers on the Waiting for you page: Approve takes it off, and Ask for changes takes it off and adds a line dated that day to notes, \"Changes asked for: \" and what to change. A task can also have layoutId, the id of a task layout it uses in place of its list's; left out to use the list's. A task can also have attachments: images such as Claude's before and after screenshots, oldest first, each with id, kind (image), data (a PNG or JPEG data URL of at most 80 KB, 81,920 characters), caption ('' for none) and at (when it was added). Task details shows them as thumbnails that open full size. Add one with the tool's attachImage call, which shrinks the image to fit, and take one off with removeImage, given the task's id and the image's id; the person can also add one with Add image and take one off with Remove. Leave out any of these a task does not have."],
      ['Custom fields', "The person's own fields are in fields in the backup file, left out when there are none. Each has id, updatedAt, name, type (text, number, date, choice for a drop-down, check for a check box, or link for a web address, http or https, or a claude:// link that opens the Claude app, or attachment for files kept in a folder for each task), options (a drop-down's options) and rank (its place, lower comes first). A task's values are in its custom, an object from a field's id to its value: text, a number, a date as YYYY-MM-DD, one of the options, true for a ticked box, or for an attachment field the task's folder: its Google Drive link, or its path in the folder the person chose. The files themselves are not in the backup: they are in that folder, inside Planner attachments (test-Planner attachments in the test version), named with the task's title, cleaned and cut to 60 characters, and its id in brackets; a path starts with the chosen folder's name. Planner sets this value itself when files are attached, so never write it. Leave a value out when there is none. A field with deleted true is hidden, and its values stay. A task layout shows the fields in its fields, in that order, after the title; a custom field is custom: followed by its id."],
      ['Saved searches', "Saved advanced searches are in searches in the backup file, left out when there are none. Each has id, updatedAt, name, done (open, done or all) and groups: a list of groups, each a list of conditions; a task matches when it matches every condition of any group. It may have show (list or grid) and layoutId (the layout whose fields the grid shows). A condition has id and field (title, notes, words, doneWhen, steps, list, area, focus, priority, due, completed, important, or custom: followed by a field's id; words tests the title and the notes together), then one of: text (contains), from and to (between, as YYYY-MM-DD days or numbers; either may be blank), values (any of: list, area or plan ids; high, medium, low or blank for priority; or a drop-down's options) or yes (true or false)."],
      ['List order and Focus plan lists', "A list can have rank too, a number that sets its place in the menu (lower comes first; lists without one come after). The person can also drag lists into order in the menu, which sets the same rank. A list can have sort too: due, importance, title, added, priority, focus, or custom: followed by a custom field's id (text, number, date, drop-down or check box), or null for the person's own order; sortReverse true runs it the other way, with tasks that have no value still last. A list can have colour too: blue, green, amber, red, purple, teal or pink, or null for none; it tints the list's page and its icon in the menu. A list can have show too: grid shows its open tasks as a table with a column for each field of its layout; left out for the usual list. While it has one, the list page shows its tasks in that order and ignores their rank, so set sort to null before putting tasks in order by rank. A Focus plan can have listId, the id of the list it is the plan for; the Focus page shows that list's name. A Focus plan can also have searchId, the saved search the Plan a sprint page (#/planner/sprint-pick/<plan id>) chooses from, and leftOut, the ids of the tasks the person put in Not in plan; change them only when the person asks. Which tasks are in a plan is still set by each task's focusId."],
      ['Your own fields and changes to the file', 'Fields Planner does not know are kept as they are when it saves, so you can add your own. When the saved file changes, Planner shows the change within a minute, or as soon as the person comes back to the page; no reload is needed. To see it at once, press Sync at the top of the page: it says Updated or Up to date. If the person pressed Let Claude edit in Settings, work in your own copy instead: the file planner-claude.json beside theirs (in Google Drive it is named with their address, ending -planner-claude.json). Read their file but never write it. Save the whole data, with your changes, to your copy, rewriting that file in place rather than deleting or replacing it, because Planner can only read a file it made. Planner merges your copy in, the most recent change winning.'],
    ]
    let el: Element | null | undefined = screen.getByRole('heading', { level: 2, name: blocks[0][0] })
    for (const [heading, text] of blocks) {
      expect(el?.tagName, heading).toBe('H2')
      expect(el?.textContent).toBe(heading)
      expect(el?.nextElementSibling?.tagName, heading).toBe('P')
      expect(el?.nextElementSibling?.textContent, heading).toBe(text)
      el = el?.nextElementSibling?.nextElementSibling
    }
    expect(el?.textContent).toBe("Claude's tool and skill")
  })
  it('claude-tools', () => {
    render(<ForAiView appUrl={url} />)
    const heading = screen.getByRole('heading', { level: 2, name: "Claude's tool and skill" })
    expect(heading.nextElementSibling?.textContent).toBe("Claude can change Planner for the person through its own copy, with Planner's own code. This tool and skill match this version of Planner. Settings, task layouts and saved searches stay the person's own: Claude proposes a change to one with the propose call, and the person accepts or dismisses it in Settings, under Proposed changes.")
    const tool = screen.getByRole('link', { name: 'Download the tool (planner-edit.mjs)' })
    const skill = screen.getByRole('link', { name: 'Download the skill (SKILL.md)' })
    expect(tool.getAttribute('href')).toBe(url + 'claude/planner-edit.mjs')
    expect(skill.getAttribute('href')).toBe(url + 'claude/SKILL.md')
    // "Planner: publish the way of working with Claude in each release"
    const workflow = screen.getByRole('link', { name: 'Download the way of working with Claude (workflow/SKILL.md, the planner-workflow skill)' })
    expect(workflow.getAttribute('href')).toBe(url + 'claude/workflow/SKILL.md')
    for (const link of [tool, skill, workflow]) {
      expect(link.hasAttribute('download')).toBe(true)
      expect(link.hasAttribute('target')).toBe(false)
    }
    const steps = [...(heading.parentElement?.querySelectorAll('ol li') ?? [])].map(li => li.textContent)
    expect(steps).toEqual([
      "In Planner's Settings, press Let Claude edit (not needed for a cloud session).",
      'Saving to a folder: give Claude that folder.',
      "Saving to Google Drive: install Google Drive for desktop, so Claude can rewrite its copy in place, and connect Claude's Google Drive connector, so it reads the latest version of the person's file.",
      "Claude in a cloud session, which cannot write the person's Drive files: keep the copy as planner-cloud.json at the top of a private GitHub repository, read the person's file through the Google Drive connector, write the copy with the tool as Claude's copy (the first write makes the file), and push it to the repository's default branch. The person enters the repository and a read-only token under Claude in the cloud in Settings.",
      "Put the skill in Claude's skills folder (for Claude Code, ~/.claude/skills/planner-edit/SKILL.md), and the tool where Claude can run it with Node 22 or later.",
    ])
    const order = [...document.querySelectorAll('h2')].map(h => h.textContent)
    expect(order.indexOf("Claude's tool and skill")).toBe(order.indexOf('File formats') - 1)
    expect(order.indexOf("Claude's tool and skill")).toBe(order.indexOf('Your own fields and changes to the file') + 1)
  })
  it('schemas', () => {
    render(<ForAiView appUrl={url} />)
    expect(screen.getByRole('heading', { level: 2, name: 'File formats' })).toBeTruthy()
    for (const [name, app] of [['Planner', 'planner'], ['Trip planner', 'trip'], ['Menu planner', 'menu'], ['Exercise planner', 'exercise'], ['Retirement planner', 'retirement']]) {
      const link = screen.getByRole('link', { name })
      expect(link.getAttribute('href')).toBe(url + 'schemas/' + app + '.schema.json')
      expect(link.getAttribute('rel')).toBe('noreferrer')
    }
  })
  it('work-orders ("Planner: a review page with a comment on each line"): the page says how work orders, rounds and decisions work, and links the review page', () => {
    render(<ForAiView appUrl="https://example.org/apps/" />)
    const text = screen.getByRole('heading', { level: 2, name: 'Work orders and the person\'s answers' }).nextElementSibling?.textContent ?? ''
    for (const part of ['spec/work-order.md', 'submitDocument', 'never write one', 'planner-qwen.json', '#/planner/waiting', '#/planner/review/<task id>?doc=<document type>']) expect(text).toContain(part)
  })
  it('agents ("Planner: an Agents page with who does each role, and a Claude running low switch"): the page names the Agents settings and that only Planner writes them', () => {
    render(<ForAiView appUrl={url} />)
    const text = screen.getByText(/^The Agents page/).textContent ?? ''
    for (const part of ['settings.agents', 'claudeRunningLow', 'paused', 'waitingLimit', 'claudeUsageLimit', 'Only Planner writes them']) expect(text).toContain(part)
    expect(screen.getByRole('link', { name: 'Agents' }).getAttribute('href')).toBe(url + '#/planner/agents')
  })
  it('issues ("Planner: post work orders as GitHub issues for runners that cannot reach Drive"): the page says what an issue holds, and that the token is the person\'s step', () => {
    render(<ForAiView appUrl={url} />)
    const text = screen.getByText(/^A runner that cannot reach/).textContent ?? ''
    for (const part of ['fenced json block', 'task (the exact title), work', 'specCards and decisions', 'Never paste or ask for a token yourself']) expect(text).toContain(part)
  })
  it('start-work ("Planner: start work on a task or a Focus plan from Planner"): the page says what Start work writes, and to press it only when asked', () => {
    render(<ForAiView appUrl={url} />)
    const text = screen.getByText(/^A task can also have work/).textContent ?? ''
    for (const part of ['"Start work" in Task details', 'startedAt', 'Press either only when the person asks.']) expect(text).toContain(part)
  })
  it('no-ben ("Planner: name the waiting page for whoever uses Planner"): the page for AI assistants never says Ben', () => {
    const { container } = render(<ForAiView appUrl={url} />)
    expect(container.textContent).toContain('Waiting for you page (#/planner/waiting)')
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('coding ("Planner: a setting that turns on coding with AI"): the page says what Coding with AI hides, and that only the person switches it', () => {
    render(<ForAiView appUrl={url} />)
    const text = screen.getByText(/^All of this shows only while Coding with AI is on/).textContent ?? ''
    for (const part of ['settings.codingWithAi', 'Let Qwen edit and Let Gemini edit', 'Only the person switches it']) expect(text).toContain(part)
  })
  it('qwen-tokens ("Planner: show Qwen\'s tokens on a work order"): the work order lists Qwen\'s tokens in the cost and on a step, and the Agents settings name claudeUsageLimit', () => {
    render(<ForAiView appUrl={url} />)
    const work = screen.getByText(/^A task can also have work/).textContent ?? ''
    for (const part of ['cost (claudeTokens, geminiTokens, qwenMinutes, qwenTokens)', 'claudeTokens, geminiTokens and qwenTokens, the tokens that step spent']) expect(work).toContain(part)
    const agents = screen.getByText(/^The Agents page/).textContent ?? ''
    expect(agents).toContain("claudeUsageLimit (the share of Claude's 5-hour or weekly limit, as a percentage, at which the runner counts Claude as running low; 80 when left out)")
    expect(agents).not.toContain('claudeMonthlyCap')
  })
})
