/** Reads a training video's script, such as menu-planner.txt. The words it understands are listed at the top of that file. */

export type Step =
  | { do: 'chapter' | 'say' | 'open' | 'press' | 'tick' | 'show' | 'meals'; text: string; line: number }
  | { do: 'type' | 'choose' | 'card'; text: string; value: string; line: number }
  | { do: 'wait'; seconds: number; line: number }
export interface Script { title: string; date: Date; steps: Step[] }

/** Two lines of captions; a longer one is hard to read before it goes. */
export const LONGEST_SAY = 130
const SPLIT: Record<string, string> = { type: ' = ', choose: ' = ', card: ' | ' }
const PLAIN = ['say', 'open', 'press', 'tick', 'show', 'meals']

export function parseScript(text: string): Script {
  const lines = text.split('\n').map((l) => l.trim())
  const start = lines.findIndex((l) => l.startsWith('date:'))
  const date = new Date(lines[start]?.slice(5).trim().replace(' ', 'T') ?? '')
  if (Number.isNaN(date.getTime())) throw new Error('The script needs a line such as "date: 2027-02-06 10:00".')
  const steps: Step[] = []
  lines.forEach((said, i) => {
    const line = i + 1
    if (i <= start || said === '') return
    const wrong = (why: string) => new Error(`Line ${String(line)}, "${said}": ${why}`)
    if (said.startsWith('# ')) { steps.push({ do: 'chapter', text: said.slice(2), line }); return }
    const [, word = '', rest = ''] = /^(\w+):\s*(.*)$/.exec(said) ?? []
    if (word === 'wait' && Number(rest) > 0) { steps.push({ do: 'wait', seconds: Number(rest), line }); return }
    if (rest === '') throw wrong('not something the video can do')
    if (word === 'type' || word === 'choose' || word === 'card') {
      const at = rest.indexOf(SPLIT[word])
      if (at < 1) throw wrong(`it needs "${SPLIT[word].trim()}" between its two parts`)
      steps.push({ do: word, text: rest.slice(0, at).trim(), value: rest.slice(at + SPLIT[word].length).trim(), line })
      return
    }
    if (!PLAIN.includes(word)) throw wrong('not something the video can do')
    if (word === 'say' && rest.length > LONGEST_SAY) throw wrong(`${String(rest.length)} letters is too long for a caption; split it in two (at most ${String(LONGEST_SAY)})`)
    steps.push({ do: word as 'say', text: rest, line })
  })
  return { title: lines[0], date, steps }
}
