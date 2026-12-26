# Import and export schemas

One JSON Schema (draft 2020-12) per app. Each describes the app's whole data file: the file its
Export and backup buttons write, the file Import and restore read, and the file it keeps in
Google Drive. Agents and other apps can use them to read these files or build ones to import.

| App | Schema | File in Google Drive |
|---|---|---|
| Planner | `planner.schema.json` | `<Google address>-planner.json` |
| Trip planner | `trip.schema.json` | `<Google address>-trip-planner.json` |
| Menu planner | `menu.schema.json` | `<Google address>-menu-planner.json` |
| Exercise planner | `exercise.schema.json` | `<Google address>-exercise-planner.json` |
| Retirement planner | `retirement.schema.json` | `<Google address>-retirement-planner.json` |

The test version (https://benjaminsimmons.github.io/apps/test/) keeps its own files, named with
`test-` in front.

Rules every file follows:

- `version` is always 1.
- Every record has an `id` and an `updatedAt` time (ISO 8601, UTC). When two copies are merged,
  records are matched by `id` and the one with the later `updatedAt` wins.
- A removed record is kept with `deleted: true`, so the removal reaches other devices and people.
- Days are `YYYY-MM-DD`.

The schemas are written by hand from each app's `src/<app>/types.ts`. Change them when those
types change.
