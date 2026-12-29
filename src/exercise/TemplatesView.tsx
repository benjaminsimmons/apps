import type { JSX } from 'react'
import type { Template } from './types.ts'
import { templateFacts } from './views.ts'

export interface TemplatesViewProps {
  /** `TEMPLATES` from `templateList.ts`. */
  templates: Template[]
  /** Copies the template (the page then opens the new plan). */
  onUse: (template: Template) => void
}

export function TemplatesView(props: TemplatesViewProps): JSX.Element {
  return (
    <section aria-labelledby="view-title">
      <h1 id="view-title">Templates</h1>
      <p className="subtitle">Ready-made plans to copy. Your copy is yours to change; the template stays as it is.</p>
      <p className="caution">Check with your doctor before starting a new exercise routine. This app gives no medical advice.</p>
      <ul className="template-list">
        {props.templates.map((t) => (
          <li key={t.id}>
            <h2 id={'template-' + t.id}>{t.name}</h2>
            <p className="template-who"><strong>Who it is for:</strong> {t.whoFor}</p>
            <p>{t.description}</p>
            {t.caution !== undefined && <p className="caution">{t.caution}</p>}
            <p className="template-facts">{templateFacts(t)}</p>
            <button type="button" aria-describedby={'template-' + t.id} onClick={() => props.onUse(t)}>Use this template</button>
          </li>
        ))}
      </ul>
    </section>
  )
}
