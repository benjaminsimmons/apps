# exercise TemplatesView.tsx

**File:** `src/exercise/TemplatesView.tsx`
**Tests:** `tests/exercise-TemplatesView.test.tsx`
**Depends on:** `src/exercise/types.ts`, `src/exercise/views.ts`, `src/exercise/starter.ts`

## Purpose
The ready-made plans, each with what it is and a button to copy it into a plan of the user's own, with the
reminder to check with a doctor first.

## Interface
```ts
import type { JSX } from 'react'
import type { Template } from './types.ts'

export interface TemplatesViewProps {
  /** `TEMPLATES` from `starter.ts`. */
  templates: Template[]
  /** Copies the template (the page then opens the new plan). */
  onUse: (template: Template) => void
}

export function TemplatesView(props: TemplatesViewProps): JSX.Element
```

## Rules
- **heading**: a `<section aria-labelledby="view-title">` with `<h1 id="view-title">` reading `Templates` and `<p className="subtitle">` reading `Ready-made plans to copy. Your copy is yours to change; the template stays as it is.`
- **caution**: then `<p className="caution">` reading `Check with your doctor before starting a new exercise routine. This app gives no medical advice.`
- **list**: then `<ul className="template-list">` with one `<li>` per template, in order, holding `<h2 id={'template-' + t.id}>` with its name, a `<p>` with its description, `<p className="template-facts">` reading `templateFacts(t)`, and a `type="button"` button reading `Use this template` with `aria-describedby={'template-' + t.id}`.
- **use**: pressing `Use this template` calls `onUse(t)` with that template.

## Shape
```tsx
import type { JSX } from 'react'
import type { Template } from './types.ts'
import { templateFacts } from './views.ts'

<section aria-labelledby="view-title">
  <h1 id="view-title">Templates</h1>
  <p className="subtitle">Ready-made plans to copy. Your copy is yours to change; the template stays as it is.</p>
  <p className="caution">Check with your doctor before starting a new exercise routine. This app gives no medical advice.</p>
  <ul className="template-list">
    {props.templates.map((t) => (
      <li key={t.id}>
        <h2 id={'template-' + t.id}>{t.name}</h2>
        <p>{t.description}</p>
        <p className="template-facts">{templateFacts(t)}</p>
        <button type="button" aria-describedby={'template-' + t.id} onClick={() => props.onUse(t)}>Use this template</button>
      </li>
    ))}
  </ul>
</section>
```

## Out of scope
Copying the template (`templates.ts`, through the page).
