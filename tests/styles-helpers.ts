// Shared by the stylesheet tests: read a stylesheet part and compile it the way the Vite plugin does.
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { compile } from '@tailwindcss/node'

export const srcDir = fileURLToPath(new URL('../src', import.meta.url))

/** The text of `src/<file>`, or '' when it does not exist yet. */
export function readStyles(file: string): string {
  const path = fileURLToPath(new URL('../src/' + file, import.meta.url))
  return existsSync(path) ? readFileSync(path, 'utf8') : ''
}

/** Compiles CSS with Tailwind; an unknown utility in an @apply throws here. */
export async function buildCss(css: string, classes: string[] = []): Promise<string> {
  const compiler = await compile(css, { base: srcDir, onDependency: () => undefined })
  return compiler.build(classes)
}

/** The declarations of the first rule whose selector is exactly `selector`. */
export function block(css: string, selector: string): string {
  const at = css.indexOf(selector + ' {')
  if (at < 0) return ''
  return css.slice(at, css.indexOf('}', at))
}
