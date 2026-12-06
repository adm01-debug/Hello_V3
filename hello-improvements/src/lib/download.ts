export function downloadFile(data: string, filename: string, type: string = 'text/plain') {
  const blob = new Blob([data], { type })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function downloadJSON(data: unknown, filename: string) {
  downloadFile(JSON.stringify(data, null, 2), filename, 'application/json')
}

export function downloadCSV(data: string[][], filename: string) {
  const csv = data.map((row) => row.join(',')).join('\n')
  downloadFile(csv, filename, 'text/csv')
}
