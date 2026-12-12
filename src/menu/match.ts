/** Words left out of every name before comparing. */
export const STOP_WORDS: string[] = ['a', 'an', 'the', 'of', 'some', 'and', 'pack', 'packet', 'bag', 'tin', 'fresh']

export function singular(word: string): string {
  if (word.endsWith('oes')) {
    return word.slice(0, -2)
  }
  if (word.length > 4 && word.endsWith('ies')) {
    return word.slice(0, -3) + 'y'
  }
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss')) {
    return word.slice(0, -1)
  }
  return word
}

export function nameWords(name: string): string[] {
  const cleaned = name.toLowerCase().replace(/[^a-z0-9]/g, ' ')
  const words = cleaned.split(/\s+/).filter(Boolean)
  return words
    .filter(word => !STOP_WORDS.includes(word))
    .map(singular)
}

export function ingredientKey(name: string): string {
  const words = nameWords(name)
  return words.length > 0 ? words.join(' ') : name.trim().toLowerCase()
}

export function matchItem(item: string, keys: string[]): string | null {
  const itemKey = ingredientKey(item)
  
  // Check for exact match
  const exactMatch = keys.find(key => key === itemKey)
  if (exactMatch) {
    return exactMatch
  }
  
  // Score each key based on how many words from the item match
  const scores: { key: string; score: number }[] = []
  
  for (const key of keys) {
    const keyWords = new Set(key.split(' '))
    const itemWords = nameWords(item)
    let score = 0
    
    for (const word of itemWords) {
      if (keyWords.has(word)) {
        score++
      }
    }
    
    scores.push({ key, score })
  }
  
  // Find the maximum score
  const maxScore = Math.max(...scores.map(s => s.score))
  
  // If no words match or max score is 0, return null
  if (maxScore === 0) {
    return null
  }
  
  // Find all keys with the maximum score
  const bestKeys = scores.filter(s => s.score === maxScore).map(s => s.key)
  
  // If there's exactly one key with the maximum score, return it
  if (bestKeys.length === 1) {
    return bestKeys[0]
  }
  
  // If there are multiple keys with the same maximum score, return null
  return null
}
