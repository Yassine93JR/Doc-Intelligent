import { rankPassages, tokenize } from './rankingEngine'

export function splitIntoPassages(document, extraction) {
  const passages = []
  const pages = extraction?.pages?.length
    ? extraction.pages
    : [{ pageNumber: null, text: extraction?.text || '' }]

  for (const page of pages) {
    const chunks = String(page.text || '')
      .split(/(?<=[.!?])\s+|\n{2,}/)
      .flatMap((s) => s.match(/[\s\S]{1,500}(?=\s|$)|[\s\S]{1,500}/g) || [])
      .map((sentence) => sentence.trim())
      .filter(Boolean)

    let buffer = ''
    let index = 0

    const pushBuffer = () => {
      if (!buffer.trim()) return
      passages.push({
        id: `${document.id}-${page.pageNumber || 'x'}-${index}`,
        documentId: document.id,
        documentName: document.name,
        page: page.pageNumber,
        text: buffer.trim(),
      })
      index += 1
      buffer = ''
    }

    for (const sentence of chunks) {
      if ((buffer + ' ' + sentence).length > 520) {
        pushBuffer()
      }
      buffer = `${buffer} ${sentence}`.trim()
    }

    pushBuffer()
  }

  return passages
}

export function searchByKeywords(query, passages) {
  const tokens = tokenize(query)
  if (!tokens.length) return []

  return passages.filter((passage) => {
    const haystack = passage.text.toLowerCase()
    return tokens.some((token) => haystack.includes(token))
  })
}

export function searchPassages(query, passages) {
  return rankPassages(query, passages)
}
