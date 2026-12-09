export function downloadText(doc: Document, fileName: string, text: string, type: string): void {
  const blob = new Blob([text], { type })
  const url = URL.createObjectURL(blob)
  
  const a = doc.createElement('a')
  a.href = url
  a.download = fileName
  doc.body.appendChild(a)
  a.click()
  doc.body.removeChild(a)
  
  URL.revokeObjectURL(url)
}
