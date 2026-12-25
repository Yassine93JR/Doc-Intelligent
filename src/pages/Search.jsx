import { useState } from 'react'
import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'
import { normalizeText, tokenize } from '../engines/rankingEngine'
import { searchPassages } from '../engines/searchEngine'

function highlight(text, tokens) {
  return text.split(/([\p{L}\p{N}]+)/u).map((part, i) => (tokens.has(normalizeText(part)) ? <mark key={i}>{part}</mark> : part))
}

export default function Search() {
  const { documents } = useDocuments()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const passages = documents.filter((d) => !filter || d.id === filter).flatMap((d) => d.extraction?.passages || [])
  const results = searchPassages(query, passages).slice(0, 30)
  const tokens = new Set(tokenize(query))

  return (
    <>
      <Header title="Recherche" subtitle="Passages classés par pertinence (BM25)" />
      <div className="app-content">
        <div className="toolbar">
          <label className="search-bar" style={{ flex: 1 }}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Mots-clés" />
          </label>
          <label className="folder-select">
            Document
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">Tous</option>
              {documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
        </div>
        {results.map((p) => (
          <article key={p.id} className="panel" style={{ marginBottom: 12 }}>
            <strong>{p.documentName}{p.page ? `, page ${p.page}` : ''}</strong>
            <p className="muted">{highlight(p.text, tokens)}</p>
          </article>
        ))}
        {query && !results.length && <p className="muted">Aucun passage trouvé.</p>}
      </div>
    </>
  )
}
