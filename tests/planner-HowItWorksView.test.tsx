// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HOW_SECTIONS, HowItWorksView } from '../src/planner/HowItWorksView.tsx'

describe('HowItWorksView', () => {
  it('heading', () => {
    render(<HowItWorksView />)
    expect(screen.getByRole('heading', { level: 1, name: 'How Planner works' }).id).toBe('view-title')
  })
  it('sections', () => {
    expect(HOW_SECTIONS).toEqual([
      'Where your tasks are kept', 'What needs the internet', 'Who can see your tasks', 'Keeping a phone and a computer in step',
      'Reminders', 'The AI helper', 'Working with Claude',
    ])
    render(<HowItWorksView />)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(HOW_SECTIONS)
  })
  it('content', () => {
    const { container } = render(<HowItWorksView />)
    const text = container.textContent ?? ''
    for (const phrase of ['When you save it you can untick "Keep the key after this visit": it is then used only until you close or reload the page, and kept in neither place.', 'A change always counts as later than the one it changes, even if a device\'s clock was ahead when that one was saved. Claude cannot change your settings, task layouts or saved searches through its copy: it can only propose a change, kept in that copy, which Planner shows in Settings under "Proposed changes" and makes only when you press Accept.', 'If you press "Let Claude edit" in Settings, Planner makes a second file beside yours, ending planner-claude.json, for Claude\'s changes. Claude only reads your file. Planner merges Claude\'s copy into yours, the most recent change winning, and saves the result to your file straight away. A change always counts as later than the one it changes, even if a device\'s clock was ahead when that one was saved. Claude cannot change your settings, task layouts or saved searches through its copy: it can only propose a change, kept in that copy, which Planner shows in Settings under "Proposed changes" and makes only when you press Accept. To stop it, delete that file.', 'Google Drive for desktop', 'backup', 'Settings', 'offline', 'most recent', 'calendar', 'Gemini', 'Every request and its answer are listed, with token counts and an estimated cost, on the AI usage page linked at the foot of every page; that list stays in this browser.', 'Only when you press "Draft a spec card with Gemini" does Planner send Google that same task, to draft a spec card; it is added to the notes only if you press "Add to the notes".', 'Suggest steps with Gemini', 'Claude', 'Reconnect Google Drive', 'press Open the folder', 'your Google account', 'hidden folder of your own Drive', 'looks at the saved file again every minute', 'Planner does not use is kept', 'shows without reloading. Press Sync at the top to look straight away.',
    "On the \"Change in bulk\" page, only when you press \"Ask Gemini\" does Planner send Google your request and what is in your lists: each task with all its fields, notes and steps, and the names of your lists, areas, Focus plans and custom fields, and your settings, task layouts and saved searches. Attachment folders are never sent. Gemini only suggests: nothing changes until you tick the changes and press \"Make these changes\", and one Undo reverses them. A setting, task layout or saved search that Gemini suggests is only proposed: it waits in Settings under \"Proposed changes\" until you press Accept. A setting, task layout or saved search that Gemini suggests is only proposed: it waits in Settings under \"Proposed changes\" until you press Accept.",
    'Only when you press "Suggest steps with Gemini" does Planner send Google that task: its name, list, notes, "Done when", due date, priority, Focus plan and its goal, size and steps. If you tick "Use the whole list", the names and steps of the other tasks still to do in that list are sent too.',
    'Only when you press "Write notes and steps with Gemini" in a task\'s details does Planner send Google that same task, to write notes and steps from its name. What Gemini writes is shown first and is added only if you press "Add these notes and steps".'])
      expect(text).toContain(phrase)
  })
  it('no-setup-words', () => {
    const { container } = render(<HowItWorksView />)
    expect(container.textContent ?? '').not.toContain('preferences')
    expect(container.textContent ?? '').not.toContain('your own Google Drive')
  })
  it('plain-words', () => {
    const { container } = render(<HowItWorksView />)
    for (const word of ['JSON', 'API', 'OAuth', 'localStorage', 'PWA']) expect(container.textContent ?? '').not.toContain(word)
  })
  it('agent-copies ("Planner: merge a copy file per agent, not only Claude\'s"): each agent\'s copy, and answers kept in your own file only', () => {
    render(<HowItWorksView />)
    expect(screen.getByText(/ending planner-qwen\.json or planner-gemini\.json/).textContent).toContain('Planner drops any answer found in an agent\'s copy.')
  })
  it('start-work ("Planner: start work on a task or a Focus plan from Planner"): Start work writes the work order to your own file, and Planner starts no agent', () => {
    render(<HowItWorksView />)
    const text = screen.getByText(/^Start work writes a work order/).textContent ?? ''
    for (const part of ['in your own file', 'The task\'s change time moves on', 'Planner itself starts no agent.']) expect(text).toContain(part)
  })
  it('no-ben ("Planner: name the waiting page for whoever uses Planner"): How it works never says Ben', () => {
    const { container } = render(<HowItWorksView />)
    expect(container.textContent).not.toMatch(/\bBen\b/)
  })
  it('coding ("Planner: a setting that turns on coding with AI"): the switch is saved with its own change time, and no agent\'s copy carries it', () => {
    render(<HowItWorksView />)
    const text = screen.getByText(/^Coding with AI is a switch/).textContent ?? ''
    for (const part of ['its own change time', 'already has a work order', 'no agent can switch it']) expect(text).toContain(part)
  })
  it('sprint-review ("Planner: a sprint review page for a Focus plan"): the last paragraph on where tasks are kept explains the carried-over note and where release notes are saved', () => {
    render(<HowItWorksView />)
    const para = screen.getByText(/^When you finish a Focus plan, the tasks still to do leave it/)
    for (const part of ['notes in your file which ones they were', 'lists no carried-over tasks', 'saved with the task in your file']) expect(para.textContent).toContain(part)
    expect(para.nextElementSibling).toBeNull()
    expect(para.parentElement?.firstElementChild?.textContent).toBe('Where your tasks are kept')
    expect(para.parentElement?.nextElementSibling?.firstElementChild?.textContent).toBe('What needs the internet')
  })
})
