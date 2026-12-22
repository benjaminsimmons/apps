# shared GeminiKeyForm.tsx

**File:** `src/shared/GeminiKeyForm.tsx`
**Tests:** `tests/shared-GeminiKeyForm.test.tsx`
**Depends on:** none

## Purpose
The Gemini key box the apps' Settings pages share ("Apps: a warning and a tick box before the Gemini key is saved"): before saving it says
where the key will be kept, and a tick box chooses whether to keep it or use it for this visit only.

## Interface
```ts
export const KEY_WHERE: string
export interface GeminiKeyFormProps { hasGeminiKey: boolean; onGeminiKey: (key: string, keep?: boolean) => void; keyInputId: string; removeClassName?: string }
export function GeminiKeyForm(props: GeminiKeyFormProps): JSX.Element
```

## Rules
- **warning**: a `<form className="key-form">`: the visible `<label htmlFor={keyInputId}>` `Your Gemini key`, a password `<input>` (`autoComplete="off"`, `aria-describedby` `keyInputId + '-where'`), then `<p className="hint" id={keyInputId + '-where'}>` reading `KEY_WHERE` (the test holds it), then a tick box `Keep the key after this visit`, ticked to start, inside its `<label>`, then the `Save key` submit button. The warning and the tick box come before the button.
- **keep**: saving with an empty box shows `<p role="status">` `Paste your key into the box first.` and calls nothing. Ticked, it calls `onGeminiKey(trimmed)` and shows `Key saved.`; unticked, `onGeminiKey(trimmed, false)` and `Key in use until you close or reload this page. It is not saved.` The box empties.
- **remove**: when `hasGeminiKey`, a `<p>` reading `A key is saved in this browser, and in your Google Drive when you use it.`, or `A key is in use for this visit only.` after a key was last saved unticked here, then a `Remove key` button calling `onGeminiKey('')`, with `className` `removeClassName` when given (Planner passes `danger`), else `secondary`.

## Exact code
Tested in a scratch copy; the runner applies it.

```
<<<<<<< SEARCH
  keyInputId: string
}
=======
  keyInputId: string
  /** The Remove key button's class: `secondary` unless given (Planner uses `danger`, like its other delete buttons). */
  removeClassName?: string
}
>>>>>>> REPLACE
<<<<<<< SEARCH
          <button type="button" className="secondary" onClick={() => props.onGeminiKey('')}>Remove key</button>
=======
          <button type="button" className={props.removeClassName ?? 'secondary'} onClick={() => props.onGeminiKey('')}>Remove key</button>
>>>>>>> REPLACE
```
