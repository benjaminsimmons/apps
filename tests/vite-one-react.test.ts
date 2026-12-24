import { describe, expect, it } from 'vitest'

// "Apps: browser tests in worktrees build two copies of React": a worktree whose node_modules links to the main
// checkout's must still build with one React, so the config dedupes it rather than each worktree patching its own.
describe('the Vite config', () => {
  it('dedupes React and React DOM', async () => {
    const config = (await import('../vite.config.ts')).default as (env: { command: 'build'; mode: string }) => { resolve?: { dedupe?: string[] } }
    expect(config({ command: 'build', mode: 'production' }).resolve?.dedupe).toEqual(['react', 'react-dom'])
  })
})
