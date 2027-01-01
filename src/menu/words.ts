/** Names as one phrase, such as `Autumn, winter and spring`: a capital on the first only. */
export function andList(names: string[]): string {
  const words = names.map((name, i) => (i === 0 ? name : name.toLowerCase()))
  return words.length < 2 ? words.join('') : words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1]
}
