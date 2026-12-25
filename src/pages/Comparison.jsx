import { useState } from 'react'
import { aiAvailable, aiCompare } from '../engines/aiEngine'
import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'
import { compareDocuments } from '../engines/comparisonEngine'
import { saveHistory } from '../services/analysisService'

export default function Comparison() {
  const { documents, prepareDocuments, processingLabel } = useDocuments()
  const [ids, setIds] = useState(['', ''])
  const [result, setResult] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function run() {
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const prepared = await prepareDocuments(ids)
      const [a, b] = ids.map((id) => prepared.find((d) => d.id === id))
      if (!a?.extraction?.text || !b?.extraction?.text) throw new Error('Un des documents ne contient pas de texte lisible.')
      const next = compareDocuments(a.extraction.text, b.extraction.text)
      setResult(next)
      if (aiAvailable()) {
        const text = await aiCompare(a.extraction.text, b.extraction.text, (s) => setResult({ ...next, ai: s }))
        setResult({ ...next, ai: text })
      } else setResult({ ...next, ai: 'L’IA ne fonctionne pas sur cet appareil : seuls les passages sont comparés.' })
      await saveHistory('comparaison', `${a.name} / ${b.name}`, next)
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header title="Comparaison" subtitle="Points communs et différences entre deux documents" />
      <div className="app-content">
        <div className="toolbar">
          {ids.map((value, i) => (
            <label key={i} className="folder-select" style={{ flex: 1 }}>
              Document {i ? 'B' : 'A'}
              <select value={value} onChange={(e) => { setIds(ids.map((v, j) => (j === i ? e.target.value : v))); setResult(null) }}>
                <option value="">Choisir</option>
                {documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </label>
          ))}
          <button type="button" className="btn btn-primary" onClick={run} disabled={busy || !ids[0] || !ids[1] || ids[0] === ids[1]}>
            {busy ? processingLabel || 'Comparaison…' : 'Comparer'}
          </button>
        </div>
        {error && <p className="alert alert-error">{error}</p>}
        {result && (
          <div className="cards-grid">
            <article className="panel" style={{ whiteSpace: 'pre-wrap' }}>
              <h3>Explication de l’IA</h3>
              <p>{result.ai}</p>
            </article>
            <article className="panel">
              <h3>Vocabulaire commun : {result.similarity} %</h3>
              <p className="muted">{result.terms.join(', ')}</p>
            </article>
            {[['Passages proches', result.common], ['Propres à A', result.onlyA], ['Propres à B', result.onlyB]].map(([title, list]) => (
              <article key={title} className="panel">
                <h3>{title}</h3>
                <ul className="plain-list">{list.map((s, i) => <li key={i}>{s}</li>)}</ul>
                {!list.length && <p className="muted">Aucun.</p>}
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  )
}
