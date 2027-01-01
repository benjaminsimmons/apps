import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { withMeals } from '../e2e/training-video/meals.ts'
import { LONGEST_SAY, parseScript } from '../e2e/training-video/script.ts'
import { parseJson } from '../src/menu/transfer.ts'

const NOW = new Date('2027-02-06T00:00:00Z')
const script = (...lines: string[]) => parseScript(['A video', 'type: notes are left alone', 'date: 2027-02-06 10:00', ...lines].join('\n'))

describe('training video script ("Menu planner: a YouTube training video that is easy to rebuild with each release")', () => {
  it('reads: each line is one thing to say or do, and the notes above the date are not', () => {
    const s = script('', '# Pick', 'say: Tick it: yes.', 'type: Add an item = Milk = 2', 'choose: Aisle = Meat', 'card: Big | small', 'press: Next week...', 'wait: 1.5')
    expect(s.title).toBe('A video')
    expect(s.steps).toEqual([
      { do: 'chapter', text: 'Pick', line: 5 }, { do: 'say', text: 'Tick it: yes.', line: 6 }, { do: 'type', text: 'Add an item', value: 'Milk = 2', line: 7 },
      { do: 'choose', text: 'Aisle', value: 'Meat', line: 8 }, { do: 'card', text: 'Big', value: 'small', line: 9 }, { do: 'press', text: 'Next week...', line: 10 }, { do: 'wait', seconds: 1.5, line: 11 },
    ])
  })
  it('wrong: a line it cannot follow is named', () => {
    expect(() => script('clikc: Add')).toThrow('Line 4, "clikc: Add": not something the video can do')
    expect(() => script('type: Amount 500 g')).toThrow('it needs "=" between its two parts')
    expect(() => script('say: ' + 'a'.repeat(LONGEST_SAY + 1))).toThrow('too long for a caption')
    expect(() => script('wait: soon')).toThrow('not something')
    expect(() => parseScript('A video\nsay: Hello')).toThrow('The script needs a line such as "date:')
  })
  it('meals: the made-up meals go in beside what the app has, and one already there is left as it is', () => {
    const first = withMeals(null, 'x\nmeals:\nSoup\n- Pumpkin, 1 kg, ALDI, veg\n', NOW)
    const both = parseJson(withMeals(first, 'x\nmeals:\nSoup\n- Onions, 2, ALDI, veg\nTacos\n- Mince, 400 g, , meat', NOW))
    expect(both.meals.map((m) => [m.name, m.ingredients.map((i) => i.name)])).toEqual([['Soup', ['Pumpkin']], ['Tacos', ['Mince']]])
    expect(() => withMeals(null, 'x\nmeals:\nSoup\n- Pumpkin, 1 kg, ALDI, Veggies', NOW)).toThrow('the aisle is one of')
  })
  it('menu-planner: its script and meals can be read', () => {
    expect(parseScript(readFileSync('e2e/training-video/menu-planner.txt', 'utf8')).steps.length).toBeGreaterThan(40)
    expect(parseJson(withMeals(null, readFileSync('e2e/training-video/menu-planner-meals.txt', 'utf8'), NOW)).meals).toHaveLength(8)
  })
})
