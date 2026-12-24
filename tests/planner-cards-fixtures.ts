// A made-up cards document for the summary tests ("Planner: the cards approval page leads with a short summary, with the full cards folded away").
import type { Task } from '../src/planner/types.ts'
import { sampleTask } from './planner-fixtures.ts'
import { doc, work } from './planner-work-fixtures.ts'

/** A small card in the usual form, with its rules named by their slugs and an optional note under them. */
export const sampleCard = (name: string, file: string, purpose: string, rules: string[], note = ''): string => [
  '# ' + name, '', '**File:** `' + file + '`', '**Tests:** `tests/' + name + '.test.ts`', '**Depends on:** none', '',
  '## Purpose', purpose, '', '## Interface', '```ts', 'export const x = 1', '```', '',
  '## Rules', ...rules.map((r) => '- **' + r + '**: ' + r + ' works.'), note, '', '## Out of scope', 'Nothing.',
].join('\n')

/** A cards document giving each file under its heading, between two lines of four backticks. */
export const cardsDocument = (files: [string, string][], before = 'A note before the files.'): string =>
  [before, ...files.flatMap(([path, text]) => ['', '### File: ' + path, '````', text, '````'])].join('\n')

export const typesCard = sampleCard('planner-types', 'src/planner/types.ts', 'The saved data\'s shapes ("Planner: a made-up task"). Kept short.', ['field'], 'A new field is left out of older files, so older files still open.')
export const thingCard = sampleCard('planner-Thing', 'src/planner/Thing.tsx', 'Shows the thing.', ['one', 'two'])
export const TEST_LINE = "it('field', () => undefined)"
export const cardsBody = cardsDocument([['spec/cards/planner-types.md', typesCard], ['tests/planner-types.test.ts', TEST_LINE], ['spec/cards/planner-Thing.md', thingCard]])

/** A task whose cards, round 1 by Claude, wait for an answer. */
export const cardsTask = (): Task => sampleTask('c', 'tasks', { title: 'Cards', work: work({ documents: [doc('cards', 1, cardsBody)] }) })
