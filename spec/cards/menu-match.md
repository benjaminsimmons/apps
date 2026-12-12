# menu match.ts

**File:** `src/menu/match.ts`
**Tests:** `tests/menu-match.test.ts`
**Depends on:** none

## Purpose
Turns ingredient names into a plain key, so `Chicken thighs` and `chicken thigh` are the same ingredient, and
matches an item read out loud (`mince meat`) to one of the week's ingredients (`Beef mince`).

## Interface
```ts
/** Words left out of every name before comparing. */
export const STOP_WORDS: string[] = ['a', 'an', 'the', 'of', 'some', 'and', 'pack', 'packet', 'bag', 'tin', 'fresh']

export function singular(word: string): string
export function nameWords(name: string): string[]
export function ingredientKey(name: string): string
export function matchItem(item: string, keys: string[]): string | null
```

## Rules
- **singular**: `singular(word)` changes the end of one lower-case word, checking in this order: a word ending `oes` loses the `es` (`tomatoes` gives `tomato`); a word longer than 4 letters ending `ies` ends `y` instead (`berries` gives `berry`); a word longer than 3 letters ending `s` but not `ss` loses the `s` (`thighs` gives `thigh`, `eggs` gives `egg`). Anything else is unchanged (`cos`, `glass`, `rice`).
- **words**: `nameWords(name)` lower-cases the name, replaces every character that is not `a` to `z` or `0` to `9` with a space, splits on spaces, drops empty pieces and every word in `STOP_WORDS`, then applies `singular` to each word. `nameWords(' Leg of LAMB ')` is `['leg', 'lamb']`; `nameWords('Cherry tomatoes')` is `['cherry', 'tomato']`; `nameWords('Stir-fry')` is `['stir', 'fry']`.
- **key**: `ingredientKey(name)` is `nameWords(name).join(' ')`, or `name.trim().toLowerCase()` when that is `''`. `ingredientKey('Chicken  Thighs')` is `'chicken thigh'`.
- **match-exact**: `matchItem(item, keys)` first checks whether `ingredientKey(item)` is one of `keys`, and gives it when it is. `matchItem('chicken thighs', ['chicken thigh', 'chicken stock'])` is `'chicken thigh'`.
- **match-words**: otherwise, each key scores the number of words of `nameWords(item)` that are among that key's words (`key.split(' ')`). The key with the highest score wins when the score is at least 1 and no other key has the same score. `matchItem('mince meat', ['beef mince', 'cos lettuce'])` is `'beef mince'`.
- **match-none**: it gives `null` when `nameWords(item)` is empty, when no key shares a word, or when two or more keys tie for the highest score. `matchItem('tomatoes', ['tinned tomato', 'cherry tomato'])` is `null`; `matchItem('milk', ['beef mince'])` is `null`.

## Out of scope
Spelling mistakes, sounds-alike words (Gemini can help with those), anything beyond whole-word matches.
