/**
 * A small JSON Schema checker for the tests: just the keywords the apps' schemas in public/schemas use.
 * Returns every place the value breaks the schema, as `path: what is wrong`; an empty list means it fits.
 */
type Schema = Record<string, unknown>

export function checkSchema(root: Schema, value: unknown): string[] {
  const errors: string[] = []
  const defs = (root.$defs ?? {}) as Record<string, Schema>
  const typeOf = (v: unknown) => (v === null ? 'null' : Array.isArray(v) ? 'array' : Number.isInteger(v) ? 'integer' : typeof v)
  const fits = (s: Schema, v: unknown) => { const before = errors.length; walk(s, v, ''); const ok = errors.length === before; errors.length = before; return ok }

  function walk(s: Schema, v: unknown, path: string): void {
    if (typeof s.$ref === 'string') return walk(defs[s.$ref.replace('#/$defs/', '')], v, path)
    const where = path === '' ? '(top)' : path
    if (Array.isArray(s.anyOf)) { if (!(s.anyOf as Schema[]).some((x) => fits(x, v))) errors.push(where + ': fits none of anyOf'); return }
    if (s.type !== undefined) {
      const want = Array.isArray(s.type) ? s.type : [s.type]
      const got = typeOf(v)
      if (!want.includes(got) && !(got === 'integer' && want.includes('number'))) { errors.push(`${where}: is ${got}, not ${want.join(' or ')}`); return }
    }
    if ('const' in s && v !== s.const) errors.push(`${where}: is not ${JSON.stringify(s.const)}`)
    if (Array.isArray(s.enum) && !s.enum.includes(v)) errors.push(`${where}: ${JSON.stringify(v)} is not one of ${s.enum.join(', ')}`)
    if (typeof s.pattern === 'string' && typeof v === 'string' && !new RegExp(s.pattern, 'u').test(v)) errors.push(`${where}: does not match ${s.pattern}`)
    if (typeof s.minimum === 'number' && typeof v === 'number' && v < s.minimum) errors.push(`${where}: below ${s.minimum}`)
    if (typeof s.maximum === 'number' && typeof v === 'number' && v > s.maximum) errors.push(`${where}: above ${s.maximum}`)
    if (Array.isArray(v)) {
      if (typeof s.minItems === 'number' && v.length < s.minItems) errors.push(`${where}: fewer than ${s.minItems} items`)
      if (typeof s.maxItems === 'number' && v.length > s.maxItems) errors.push(`${where}: more than ${s.maxItems} items`)
      if (s.uniqueItems === true && new Set(v.map((x) => JSON.stringify(x))).size !== v.length) errors.push(`${where}: has repeated items`)
      if (s.items !== undefined) v.forEach((x, i) => walk(s.items as Schema, x, `${path}[${i}]`))
    }
    if (typeOf(v) === 'object') {
      const obj = v as Record<string, unknown>
      const props = (s.properties ?? {}) as Record<string, Schema>
      for (const key of (s.required ?? []) as string[]) if (!(key in obj)) errors.push(`${where}: missing ${key}`)
      for (const [key, child] of Object.entries(obj)) {
        if (key in props) walk(props[key], child, path === '' ? key : `${path}.${key}`)
        else if (s.additionalProperties === false) errors.push(`${where}: unknown field ${key}`)
        else if (typeof s.additionalProperties === 'object') walk(s.additionalProperties as Schema, child, `${path}.${key}`)
      }
    }
  }

  walk(root, value, '')
  return errors
}
