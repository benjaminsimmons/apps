# planner DocumentText.tsx

**File:** `src/planner/DocumentText.tsx`
**Tests:** `tests/planner-ReviewPage.test.tsx`
**Depends on:** `src/planner/documentBlocks.ts`, `src/planner/CommentOn.tsx`

## Purpose
A work document laid out with its headings, bullets, tables and code, and a comment button on each line ("Planner: build reviews open as a short, structured page").

## Interface
```tsx
import type { JSX } from 'react'
import type { Commenting } from './CommentOn.tsx'
export function InlineText({ text }: { text: string }): JSX.Element
export function DocumentText({ body, commenting }: { body: string; commenting: Commenting }): JSX.Element
```

## Rules
- **group**: a `<div role="group" aria-label="The document, line by line">` with each of `documentBlocks(body)`; a heading of level n is `<h(n+2)>`, 6 at most.
- **comment**: every heading, paragraph, bullet, table row and code line that is not blank has a `CommentOn` named `line n`.
- **safe**: Planner makes every element itself and never reads the text as HTML, so an agent's text cannot run anything.

## Out of scope
The short parts, which `BuildReviewBody.tsx` shows.

## Exact code
Tested in a scratch copy; the runner applies it.

```
/** A work document laid out with its headings, bullets, tables and code, and a comment button on each line
 * ("Planner: build reviews open as a short, structured page"). Planner makes every element itself: the text is never read as HTML. */
import { createElement, type JSX } from 'react'
import { documentBlocks, inlineParts, type Block } from './documentBlocks.ts'
import { CommentOn, type Commenting } from './CommentOn.tsx'

/** One line's text with its bold, code and links. */
export function InlineText({ text }: { text: string }): JSX.Element {
  return <>{inlineParts(text).map((p, i) => p.kind === 'bold' ? <strong key={i}>{p.text}</strong> : p.kind === 'code' ? <code key={i}>{p.text}</code>
    : p.kind === 'link' ? <a key={i} href={p.href} target="_blank" rel="noreferrer">{p.text}</a> : p.text)}</>
}

export function DocumentText({ body, commenting }: { body: string; commenting: Commenting }): JSX.Element {
  const comment = (line: number) => <CommentOn commenting={commenting} line={line} place="line" name={'line ' + line} />
  const block = (b: Block): JSX.Element => {
    if (b.kind === 'heading') return <div className="review-line">{createElement('h' + Math.min(6, b.level + 2), null, <InlineText text={b.text} />)}{comment(b.line)}</div>
    if (b.kind === 'text') return <div className="review-line"><p><InlineText text={b.text} /></p>{comment(b.line)}</div>
    if (b.kind === 'code') return <div className="review-code">{b.lines.map((l) => <div key={l.line} className="review-line"><code>{l.text === '' ? ' ' : l.text}</code>{l.text.trim() !== '' && comment(l.line)}</div>)}</div>
    if (b.kind === 'table') {
      return (
        <div className="review-table"><table>
          <thead><tr>{b.head.map((c, i) => <th key={i} scope="col"><InlineText text={c} /></th>)}<th scope="col"><span className="sr-only">Your comment</span></th></tr></thead>
          <tbody>{b.rows.map((r) => <tr key={r.line}>{b.head.map((_, i) => <td key={i}><InlineText text={r.cells[i] ?? ''} /></td>)}<td>{comment(r.line)}</td></tr>)}</tbody>
        </table></div>
      )
    }
    const items = b.items.map((item) => <li key={item.line} value={item.number} data-depth={item.depth}><div className="review-line"><span><InlineText text={item.text} /></span>{comment(item.line)}</div></li>)
    return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>
  }
  return <div className="review-document" role="group" aria-label="The document, line by line">{documentBlocks(body).map((b, i) => <div key={i}>{block(b)}</div>)}</div>
}
```
