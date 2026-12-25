import { tokenize } from './rankingEngine'

const sentences = (t) => String(t || '').split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s.length > 30)

function jaccard(a, b) {
  let n = 0
  for (const x of a) if (b.has(x)) n += 1
  return n / (a.size + b.size - n || 1)
}

export function compareDocuments(textA, textB) {
  const prep = (t) => sentences(t).slice(0, 1500).map((text) => ({ text, set: new Set(tokenize(text)) }))
  const a = prep(textA)
  const b = prep(textB)
  const A = new Set(tokenize(textA))
  const B = new Set(tokenize(textB))
  const close = (s, others) => others.some((o) => jaccard(s.set, o.set) >= 0.5)
  const only = (x, y) => x.filter((s) => !close(s, y)).map((s) => s.text).slice(0, 15)
  return {
    similarity: Math.round(jaccard(A, B) * 100),
    common: a.filter((s) => close(s, b)).map((s) => s.text).slice(0, 15),
    onlyA: only(a, b),
    onlyB: only(b, a),
    terms: [...A].filter((t) => B.has(t) && t.length > 3).slice(0, 20),
  }
}
