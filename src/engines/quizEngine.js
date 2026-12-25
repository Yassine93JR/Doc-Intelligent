// Quiz à trous : immédiat, et la bonne réponse vient toujours du cours
import { buildExtractiveSummary } from './summaryEngine'

const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1])
const words = (t) => t.match(/\p{L}{6,}/gu) || []
const SKIP = /^(toujours|souvent|lorsque|ensuite|également|pendant|plusieurs|certains|quelques|comment|pourquoi|depuis|encore|chaque|permet|permettent)$/i

export function buildQuiz(passages, count = 5) {
  const all = passages.map((p) => p.text).join(' ')
  const freq = new Map()
  for (const word of words(all)) {
    const key = word.toLowerCase()
    if (!SKIP.test(key)) freq.set(key, (freq.get(key) || 0) + 1)
  }
  const terms = [...freq.keys()]
  const used = new Set()
  const out = []
  for (const passage of shuffle(passages)) {
    for (const sentence of shuffle(buildExtractiveSummary(passage.text, 3).sentences)) {
      const answer = words(sentence)
        .filter((w) => freq.has(w.toLowerCase()) && !used.has(w.toLowerCase()))
        .sort((a, b) => freq.get(b.toLowerCase()) - freq.get(a.toLowerCase()) || b.length - a.length)[0]
      if (!answer) continue
      const low = answer.toLowerCase()
      const present = new Set(words(sentence).map((w) => w.toLowerCase()))
      const wrong = shuffle(terms.filter((t) => !present.has(t) && t.slice(0, 5) !== low.slice(0, 5)))
        .sort((a, b) => Math.abs(a.length - low.length) - Math.abs(b.length - low.length))
        .slice(0, 2)
      if (wrong.length < 2) continue
      used.add(low)
      const gap = new RegExp(`(?<!\\p{L})${answer}(?!\\p{L})`, 'gu')
      out.push({ question: sentence.replace(gap, '_____'), answer: low, choices: shuffle([low, ...wrong]), passage })
      break
    }
    if (out.length === count) break
  }
  return out
}
