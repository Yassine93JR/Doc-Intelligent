import { useState } from 'react'
import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'
import { buildQuiz } from '../engines/quizEngine'

export default function Quiz() {
  const { documents, prepareDocuments } = useDocuments()
  const [id, setId] = useState('')
  const [questions, setQuestions] = useState([])
  const [picked, setPicked] = useState({})
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)

  async function generate() {
    setBusy(true)
    setQuestions([])
    setPicked({})
    setStatus('Lecture du cours…')
    try {
      const [doc] = await prepareDocuments([id])
      const made = buildQuiz((doc?.extraction?.passages || []).filter((p) => p.text.length > 40))
      setQuestions(made)
      setStatus(made.length ? '' : 'Ce document est trop court pour créer un quiz.')
    } catch (e) {
      setStatus(`Le quiz a échoué : ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  const answered = Object.keys(picked).length
  const score = questions.filter((q, i) => picked[i] === q.answer).length

  return (
    <>
      <Header title="Quiz" subtitle="Testez-vous sur vos cours" />
      <div className="app-content">
        <div className="toolbar">
          <label className="folder-select" style={{ flex: 1 }}>
            Cours
            <select value={id} disabled={busy} onChange={(e) => { setId(e.target.value); setQuestions([]); setStatus('') }}>
              <option value="">Choisir un document</option>
              {documents.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </label>
          <button type="button" className="btn btn-primary" onClick={generate} disabled={!id || busy}>
            {questions.length ? 'Nouveau quiz' : 'Créer le quiz'}
          </button>
        </div>
        {!documents.length && <p className="muted">Importez d’abord un cours dans l’onglet Docs.</p>}
        {status && <p className="muted">{status}</p>}
        {questions.map((q, i) => (
          <article key={i} className="panel" style={{ marginBottom: 12 }}>
            <h3>{i + 1}. Complétez : {q.question}</h3>
            {q.choices.map((c) => (
              <button key={c} type="button" className="btn btn-ghost" style={{ width: '100%', marginTop: 8, height: 'auto', whiteSpace: 'normal' }}
                disabled={picked[i] !== undefined} onClick={() => setPicked({ ...picked, [i]: c })}>
                {picked[i] !== undefined && (c === q.answer ? '✅ ' : c === picked[i] ? '❌ ' : '')}{c}
              </button>
            ))}
            {picked[i] !== undefined && (
              <p className="muted">{picked[i] === q.answer ? 'Bonne réponse.' : `Faux. Bonne réponse : ${q.answer}`} Extrait du cours{q.passage.page ? ` (page ${q.passage.page})` : ''} : {q.passage.text}</p>
            )}
          </article>
        ))}
        {!busy && answered > 0 && answered === questions.length && <h2>Score : {score} / {questions.length}</h2>}
      </div>
    </>
  )
}
