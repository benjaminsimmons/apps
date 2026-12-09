# csv.ts

**File:** `src/shared/csv.ts`
**Tests:** `tests/csv.test.ts`
**Depends on:** none

## Purpose
Turns rows into comma-separated text that spreadsheets open, and reads such text back, for every app's import and export.

## Interface
```ts
export function toCsv(header: string[], rows: string[][]): string
export function parseCsv(text: string): string[][]
```

## Rules
- **to-csv-lines**: `toCsv` writes the header line, then one line per row, joined with `\n`, with no line ending after the last line. Cells are joined with `,`.
- **to-csv-quotes**: a cell containing a comma, a double quote, a carriage return or a newline is wrapped in double quotes, and each double quote inside is doubled. Example: `He said "hi", then left` becomes `"He said ""hi"", then left"`.
- **parse-basic**: `parseCsv('a,b\n1,2')` gives `[['a', 'b'], ['1', '2']]`.
- **parse-quotes**: quoted cells may hold commas, newlines and doubled quotes. Example: `parseCsv('"x, y","say ""hi""\nz"')` gives `[['x, y', 'say "hi"\nz']]`.
- **parse-line-endings**: `\r\n` line endings work like `\n`, and a final line ending does not add an empty row. Example: `parseCsv('a,b\r\n1,2\r\n')` gives `[['a', 'b'], ['1', '2']]`.
- **parse-empty**: `parseCsv('')` gives `[]`; empty cells are empty strings: `parseCsv('a,,c')` gives `[['a', '', 'c']]`.
- **round-trip**: `parseCsv(toCsv(header, rows))` gives `[header, ...rows]` for any strings.

## Shape
`parseCsv` walks the text one character at a time with an index `i`, a `row: string[]`, a `cell` string and an `inQuotes` flag:
- outside quotes, `\r` followed by `\n` is one line ending: end the cell and the row, and step `i` past both characters;
  a lone `\n` or `\r` is also a line ending;
- after the loop, push the last cell and row only if the text did not end with a line ending.
Never split the text on line endings first: quoted cells may hold newlines.

## Out of scope
Other separators, type conversion, files larger than memory.
