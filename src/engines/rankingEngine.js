const STOPWORDS = new Set([
  'alors', 'au', 'aucuns', 'aussi', 'autre', 'avant', 'avec', 'avoir', 'bon',
  'car', 'ce', 'cela', 'ces', 'ceux', 'chaque', 'ci', 'comme', 'comment',
  'dans', 'de', 'des', 'du', 'dedans', 'dehors', 'depuis', 'deux', 'devoir',
  'donc', 'dos', 'droite', 'debut', 'elle', 'elles', 'en', 'encore', 'essai',
  'est', 'et', 'eu', 'fait', 'faites', 'fois', 'font', 'hors', 'ici', 'il',
  'ils', 'je', 'juste', 'la', 'le', 'les', 'leur', 'là', 'ma', 'maintenant',
  'mais', 'mes', 'mien', 'moins', 'mon', 'mot', 'meme', 'ni', 'nommes',
  'notre', 'nous', 'nouveaux', 'ou', 'ou', 'par', 'parce', 'parole', 'pas',
  'personnes', 'peut', 'peu', 'piece', 'plupart', 'pour', 'pourquoi', 'quand',
  'que', 'quel', 'quelle', 'quelles', 'quels', 'qui', 'sa', 'sans', 'ses',
  'seulement', 'si', 'sien', 'son', 'sont', 'sous', 'soyez', 'sujet', 'sur',
  'ta', 'tandis', 'tellement', 'tels', 'tes', 'ton', 'tous', 'tout', 'trop',
  'tres', 'tu', 'voient', 'vont', 'votre', 'vous', 'vu', 'ca', 'cet', 'cette',
  'etre', 'ete', 'etee', 'etees', 'etes', 'suis', 'sommes', 'ont', 'avait',
  'the', 'and', 'of', 'to', 'a', 'in', 'is',
])

export function normalizeText(text) {
  return String(text || '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
}

export function tokenize(text) {
  return normalizeText(text)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length > 1 && !STOPWORDS.has(token))
}

export function rankPassages(query, passages, { k1 = 1.5, b = 0.75 } = {}) {
  const queryTokens = tokenize(query)
  if (!queryTokens.length || !passages.length) return []

  const documents = passages.map((passage) => ({
    passage,
    tokens: tokenize(passage.text),
  }))

  const avgdl =
    documents.reduce((total, document) => total + document.tokens.length, 0) /
      documents.length || 1

  const documentFrequency = new Map()
  for (const document of documents) {
    for (const token of new Set(document.tokens)) {
      documentFrequency.set(token, (documentFrequency.get(token) || 0) + 1)
    }
  }

  const total = documents.length

  return documents
    .map((document) => {
      const frequencies = new Map()
      for (const token of document.tokens) {
        frequencies.set(token, (frequencies.get(token) || 0) + 1)
      }

      let score = 0
      for (const token of queryTokens) {
        const tf = frequencies.get(token) || 0
        if (!tf) continue
        const df = documentFrequency.get(token) || 0
        const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5))
        const denominator = tf + k1 * (1 - b + b * (document.tokens.length / avgdl))
        score += idf * ((tf * (k1 + 1)) / denominator)
      }

      return { ...document.passage, score }
    })
    .filter((passage) => passage.score > 0)
    .sort((a, b) => b.score - a.score)
}
