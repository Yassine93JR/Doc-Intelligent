import { DATE_REGEX, NUMBER_REGEX } from '../engines/patterns'
import { useEffect, useMemo, useState } from 'react'
import { saveHistory } from '../services/analysisService'
import { aiAvailable, aiSummary } from '../engines/aiEngine'
import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'
import { buildExtractiveSummary } from '../engines/summaryEngine'


export default function Analysis() {
  const { documents, prepareDocuments, processingLabel } = useDocuments()
  const [selectedId, setSelectedId] = useState('')
  const [analysis, setAnalysis] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const selectedDocument = useMemo(
    () => documents.find((document) => document.id === selectedId) || null,
    [documents, selectedId],
  )

  const [ai, setAi] = useState({ text: '', status: '' })
  useEffect(() => setAi({ text: '', status: '' }), [selectedId])

  const [docForAi, setDocForAi] = useState(null)

  async function runAi(doc) {
    setBusy(true)
    try {
      const text = await aiSummary(doc.extraction.text, (status) => setAi((c) => ({ ...c, status })), (partial) => setAi({ text: partial, status: '' }))
      setAi({ text, status: '' })
      await saveHistory('résumé IA', doc.name, text)
    } catch (e) {
      setAi({ text: '', status: '' })
      setError(`Le résumé par IA a échoué : ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  async function runAnalysis() {
    if (!selectedId) return
    setBusy(true)
    setError('')

    try {
      const [prepared] = await prepareDocuments([selectedId])
      const text = prepared?.extraction?.text || ''

      if (!text.trim()) {
        setAnalysis(null)
        setError('Aucun texte exploitable n’a pu être lu dans ce document.')
        return
      }

      const summary = buildExtractiveSummary(text, 6)
      const result = {
        summary: summary.summary,
        keywords: summary.keywords,
        sentences: summary.sentences,
        dates: [...new Set(text.match(DATE_REGEX) || [])],
        numbers: [...new Set(text.match(NUMBER_REGEX) || [])].slice(0, 20),
      }
      setAnalysis(result)
      setAi({ text: '', status: '' })
      setDocForAi(prepared)
    } catch {
      setError('L’analyse du document a échoué.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header
        title="Analyse documentaire"
        subtitle="Résumés, mots-clés, dates et chiffres importants"
      />
      <div className="app-content">
        <section className="page-intro">
          <div>
            <h2>Préparer une analyse</h2>
            <p>Les PDF scannés sont lus par OCR dans le navigateur, sans envoi externe du document.</p>
          </div>
        </section>

        <div className="toolbar">
          <label className="folder-select" style={{ flex: 1 }}>
            Document
            <select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              <option value="">Choisir un document</option>
              {documents.map((document) => (
                <option key={document.id} value={document.id}>
                  {document.name}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="btn btn-primary"
            onClick={runAnalysis}
            disabled={!selectedId || busy}
          >
            {busy ? processingLabel || 'Analyse...' : 'Analyser'}
          </button>
        </div>

        <p className="muted">
          {aiAvailable()
            ? 'Premier usage : téléchargement d’environ 1 Go, à faire en Wi-Fi. Relisez les formules et les chiffres.'
            : 'IA indisponible : ce navigateur ne prend pas en charge WebGPU. Essayez Chrome ou Edge sur ordinateur.'}
        </p>
        {ai.status && <p className="muted">{ai.status}</p>}
        {ai.text && <article className="panel" style={{ whiteSpace: 'pre-wrap' }}>{ai.text}</article>}

        {error ? <p className="alert alert-error">{error}</p> : null}

        {analysis ? (
          <div className="cards-grid">
            <article className="panel">
              <h3>Points clés</h3>
              <ul className="plain-list">{analysis.sentences.map((s) => <li key={s}>{s}</li>)}</ul>
              {aiAvailable() && docForAi?.id === selectedId && !ai.text && (
                <button type="button" className="btn btn-primary" disabled={busy} onClick={() => runAi(docForAi)}>Rédiger la fiche avec l’IA</button>
              )}
            </article>
            <article className="panel">
              <h3>Mots-clés</h3>
              <p className="muted">{analysis.keywords.join(', ') || 'Aucun mot-clé détecté.'}</p>
            </article>
            <article className="panel">
              <h3>Dates importantes</h3>
              <p className="muted">{analysis.dates.join(', ') || 'Aucune date détectée.'}</p>
            </article>
            <article className="panel">
              <h3>Chiffres importants</h3>
              <p className="muted">{analysis.numbers.join(', ') || 'Aucun chiffre détecté.'}</p>
            </article>
            <article className="panel">
              <h3>Document analysé</h3>
              <p className="muted">{selectedDocument?.name}</p>
            </article>
          </div>
        ) : (
          <div className="empty-state">
            <h3>{documents.length ? 'Choisissez un document' : 'Aucun document à analyser'}</h3>
            <p>
              {documents.length
                ? 'Lancez l’analyse pour obtenir un résumé, des mots-clés, des dates et des chiffres.'
                : 'Importez d’abord un fichier dans la bibliothèque.'}
            </p>
          </div>
        )}
      </div>
    </>
  )
}
