/** The tasks in what was said: "next task" starts another one. Each starts with a capital letter. */
export function spokenTasks(heard: string): string[] {
  return heard
    .split(/[\s,.;]*\b(?:next|new) task\b[\s,.;:]*/i)
    .map((t) => t.trim().replace(/[.,;]+$/, ''))
    .filter((t) => t !== '')
    .map((t) => t[0].toUpperCase() + t.slice(1))
}
