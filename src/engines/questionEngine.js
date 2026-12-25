import { DATE_REGEX, NUMBER_REGEX } from './patterns'
import { searchPassages } from './searchEngine'
import { tokenize } from './rankingEngine'
import { buildExtractiveSummary } from './summaryEngine'


function splitSentences(text) {
  return String(text || '')
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 20)
}

function asksForDates(question) {
  return /(^|\s|’|')(dates?|quand|ann[eé]es?|jours?|mois)(?![a-zé])/i.test(question)
}

function asksForNumbers(question) {
  return /(chiffres?|nombres?|montants?|combien|pourcentages?|valeurs?|concentrations?|\bph\b)/i.test(question)
}

function asksForOverview(question) {
  return /(de quoi|parle|sujet|resume|résume|theme|thème|presente|présente)/i.test(question)
}

function formatSource(passage) {
  return passage.page
    ? `${passage.documentName}, page ${passage.page}`
    : passage.documentName
}

function uniqueSources(passages) {
  return [...new Set(passages.map(formatSource))]
}

function collectMatches(passages, regex) {
  const results = []

  for (const passage of passages) {
    const matches = passage.text.match(regex) || []
    for (const match of matches) {
      results.push({
        value: match,
        context: passage.text,
        source: formatSource(passage),
        passage,
      })
    }
  }

  return results
}

function overviewAnswer(passages) {
  const text = passages.map((passage) => passage.text).join(' ')
  const summary = buildExtractiveSummary(text, 5)

  if (!summary.summary && !passages.length) return null

  const usedPassages = passages.slice(0, 4)
  return {
    answer: summary.summary || usedPassages.map((passage) => passage.text).join(' '),
    sources: uniqueSources(usedPassages),
    passages: usedPassages,
    justified: true,
  }
}

export function answerQuestion(question, passages) {
  const cleaned = String(question || '').trim()
  if (!cleaned) {
    return {
      answer: 'Posez une question sur vos documents.',
      sources: [],
      passages: [],
      justified: false,
    }
  }

  if (!passages.length) {
    return {
      answer:
        'Aucun texte exploitable n’a été trouvé. Le document est peut-être vide, protégé, ou l’OCR n’a pas réussi à le lire.',
      sources: [],
      passages: [],
      justified: false,
    }
  }

  if (asksForOverview(cleaned)) {
    const overview = overviewAnswer(passages)
    if (overview) return overview
  }

  if (asksForDates(cleaned)) {
    const dates = collectMatches(passages, DATE_REGEX)
    if (dates.length) {
      const unique = []
      const seen = new Set()
      for (const item of dates) {
        const key = `${item.value}-${item.source}`
        if (seen.has(key)) continue
        seen.add(key)
        unique.push(item)
      }

      return {
        answer: `Voici les dates retrouvées dans le document :\n${unique
          .slice(0, 8)
          .map((item) => `• ${item.value} — ${item.context}`)
          .join('\n')}`,
        sources: uniqueSources(unique.map((item) => item.passage)),
        passages: unique.slice(0, 4).map((item) => item.passage),
        justified: true,
      }
    }
  }

  if (asksForNumbers(cleaned)) {
    const numbers = collectMatches(passages, NUMBER_REGEX)
    if (numbers.length) {
      const unique = []
      const seen = new Set()
      for (const item of numbers) {
        const key = `${item.value}-${item.source}`
        if (seen.has(key)) continue
        seen.add(key)
        unique.push(item)
      }

      return {
        answer: `Voici les chiffres retrouvés dans le document :\n${unique
          .slice(0, 10)
          .map((item) => `• ${item.value} — ${item.context}`)
          .join('\n')}`,
        sources: uniqueSources(unique.map((item) => item.passage)),
        passages: unique.slice(0, 4).map((item) => item.passage),
        justified: true,
      }
    }
  }

  const ranked = searchPassages(cleaned, passages)
  const topPassages = ranked.slice(0, 5)

  if (!topPassages.length || !tokenize(cleaned).length) {
    return {
      answer:
        'Je ne peux pas justifier de réponse avec les documents sélectionnés. Essayez d’autres mots-clés présents dans le texte.',
      sources: [],
      passages: [],
      justified: false,
    }
  }

  const wanted = new Set(tokenize(cleaned))
  const answer = topPassages
    .flatMap((passage, rank) =>
      passage.text.split(/(?<=[.!?])\s+|\n+/).map((sentence) => ({
        sentence: sentence.trim(),
        score: new Set(tokenize(sentence).filter((t) => wanted.has(t))).size * 10 - rank,
      })),
    )
    .filter((item) => item.sentence)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.sentence)
    .join(' ')

  return {
    answer,
    sources: uniqueSources(topPassages),
    passages: topPassages,
    justified: true,
  }
}
