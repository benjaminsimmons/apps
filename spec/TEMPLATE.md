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
