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
