export interface Edition {
  /** True in the test version. */
  test: boolean
  /** The start of every name this build saves under in the browser. */
  prefix: string
  /** Shown at the top of every page and in the tab title; '' in the main version. */
  label: string
}

export const TEST_LABEL = 'Test version'

/** Reads the build's settings: VITE_EDITION set to 'test' makes the test version. */
export function editionFrom(env: { VITE_EDITION?: string }): Edition {
  const test = env.VITE_EDITION === 'test'
  return { test, prefix: test ? 'apps-test:' : 'apps:', label: test ? TEST_LABEL : '' }
}

export const EDITION: Edition = editionFrom(import.meta.env as { VITE_EDITION?: string })
