# <file name>

**File:** `src/<folder>/<file>.ts` (or `.tsx` for a React component)
**Tests:** `tests/<file>.test.ts` (or `.test.tsx`), or `none`
**Depends on:** `src/lib/types.ts` (direct imports only), or `none`

## Purpose
<One or two sentences: what this file is for, in words a person can read.>

## Interface
```ts
import type { <Type> } from '../lib/types.ts'

export function <name>(<args>): <ReturnType>
```

## Rules
- **<rule-slug>**: <one behaviour>. Example (when the result is not plain): `<call>` gives `<result>`.
- **<rule-slug>**: <one behaviour, with exact text, messages or class names>. Example: ...

## Shape
<Optional. A skeleton with one member written out in full, or a page's element skeleton.>

## Out of scope
<What not to build.>

## Exact code
<Only when the code is already written and tested in a scratch copy; leave the section out otherwise. Edit blocks
for a change, or the whole file for a new one. The runner applies it without the model. Replace it with each change.>
