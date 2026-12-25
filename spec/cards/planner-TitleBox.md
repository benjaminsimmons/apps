# planner TitleBox.tsx

**File:** `src/planner/TitleBox.tsx`
**Tests:** `tests/planner-TitleBox.test.tsx`
**Depends on:** none

## Purpose
The box a task's title is typed in ("Task text box height should expand and wrap text"): long text wraps and the box grows taller to fit it. A title is still one line of text.

## Interface
```ts
import type { JSX } from 'react'

export function TitleBox(props: { id: string; value: string; onChange: (value: string) => void }): JSX.Element
```

## Rules
- **box**: a `<textarea className="title-box" rows={1} autoComplete="off">` with the given `id` and `value`. The caller gives it its label.
- **enter-submits**: Enter never adds a line break; it submits the form the box is in, as in a one-line box. Enter that finishes a word in an input method (`isComposing`) is left alone.
- **one-line**: line breaks in pasted text become single spaces before `onChange` is called.
- **grows**: the `title-box` style grows the box with its text. In a browser without `field-sizing`, an effect sets the height from `scrollHeight` instead.

## Shape
The whole file, exactly:
```tsx
import { useLayoutEffect, useRef, type JSX, type KeyboardEvent } from 'react'

export function TitleBox(props: { id: string; value: string; onChange: (value: string) => void }): JSX.Element {
  const box = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = box.current
    if (!el || (typeof CSS !== 'undefined' && CSS.supports('field-sizing', 'content'))) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`
  }, [props.value])
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.nativeEvent.isComposing) return
    e.preventDefault()
    e.currentTarget.form?.requestSubmit()
  }
  return (
    <textarea id={props.id} ref={box} className="title-box" rows={1} autoComplete="off" value={props.value}
      onKeyDown={onKeyDown} onChange={(e) => props.onChange(e.target.value.replace(/\s*[\r\n]+\s*/g, ' '))} />
  )
}
```

## Out of scope
The label, checking the title, saving.
