export function toCsv(header: string[], rows: string[][]): string {
  const escapeCell = (cell: string): string => {
    if (cell.includes(',') || cell.includes('"') || cell.includes('\n') || cell.includes('\r')) {
      // Escape quotes by doubling them and wrap in quotes
      return `"${cell.replace(/"/g, '""')}"`
    }
    return cell
  }

  const lines: string[] = []
  
  // Add header
  lines.push(header.map(escapeCell).join(','))
  
  // Add rows
  for (const row of rows) {
    lines.push(row.map(escapeCell).join(','))
  }
  
  return lines.join('\n')
}

export function parseCsv(text: string): string[][] {
  const result: string[][] = []
  let i = 0
  let row: string[] = []
  let cell = ''
  let inQuotes = false
  
  while (i < text.length) {
    const char = text[i]
    
    if (inQuotes) {
      if (char === '"') {
        // Check if this is a doubled quote
        if (i + 1 < text.length && text[i + 1] === '"') {
          cell += '"'
          i++ // Skip the next quote
        } else {
          // End of quoted section
          inQuotes = false
        }
      } else {
        cell += char
      }
    } else {
      if (char === '"') {
        // Start of quoted section
        inQuotes = true
      } else if (char === '\n' || (char === '\r' && i + 1 < text.length && text[i + 1] === '\n')) {
        // End of cell and row
        row.push(cell)
        cell = ''
        
        // Handle \r\n
        if (char === '\r' && i + 1 < text.length && text[i + 1] === '\n') {
          i++
        }
        
        // End of row
        result.push(row)
        row = []
      } else if (char === ',') {
        // End of cell
        row.push(cell)
        cell = ''
      } else {
        cell += char
      }
    }
    
    i++
  }
  
  // Add the last cell and row if they exist
  if (text.length > 0 && !(text[text.length - 1] === '\n' || text[text.length - 1] === '\r')) {
    row.push(cell)
    result.push(row)
  }
  
  return result
}
