import { tokenize } from './rankingEngine'

function splitSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?])\s+|\n(?=\p{Lu})/u)
    .map((sentence) => sentence.trim())
    .filter((s) => s.length > 30 && s.length < 400 && (s.match(/\p{L}/gu)?.length || 0) > s.length * 0.55)
}

export function buildExtractiveSummary(text, limit = 5) {
  const sentences = splitSentences(text)
  if (!sentences.length) {
    return { summary: '', keywords: [], sentences: [] }
  }

  const frequencies = new Map()
  for (const token of tokenize(text)) {
    frequencies.set(token, (frequencies.get(token) || 0) + 1)
  }

  const scored = sentences.map((sentence, index) => {
    const tokens = new Set(tokenize(sentence))
    const sum = [...tokens].reduce((total, t) => total + frequencies.get(t), 0)
    return { sentence, index, tokens, score: sum / Math.sqrt(tokens.size || 1) }
  })
  const picked = []
  for (const item of scored.sort((a, b) => b.score - a.score)) {
    // écarte les redites
    const repeated = picked.some((p) => [...item.tokens].filter((t) => p.tokens.has(t)).length > item.tokens.size * 0.6)
    if (!repeated) picked.push(item)
    if (picked.length === limit) break
  }
  const rankedSentences = picked.sort((a, b) => a.index - b.index).map((p) => p.sentence)

  const keywords = [...frequencies.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([word]) => word)

  return {
    summary: rankedSentences.join(' '),
    keywords,
    sentences: rankedSentences,
  }
}
