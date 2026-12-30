import type { JSX } from 'react'

/** Google's page where a key is made. */
export const GEMINI_KEY_PAGE = 'https://aistudio.google.com/apikey'

export interface GeminiSetupProps {
  /** What a key lets the app do, in a sentence or two. */
  what: string
  /** What is sent to Google, and when. */
  sent: string
}

/** What the AI helper does, how to get a free key in three steps, and what is sent, above the key box on every Settings page. */
export function GeminiSetup({ what, sent }: GeminiSetupProps): JSX.Element {
  return (
    <>
      <p>{'You do not need this: everything else works without it. ' + what}</p>
      <h3>Get a free key</h3>
      <ol className="key-steps">
        <li>Open <a href={GEMINI_KEY_PAGE} target="_blank" rel="noreferrer">Google AI Studio</a> and sign in with a Google account.</li>
        <li>Press Create API key, then copy the key it shows.</li>
        <li>Paste the key below and press Save key.</li>
      </ol>
      <p className="hint">{sent}</p>
    </>
  )
}
