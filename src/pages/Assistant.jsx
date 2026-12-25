import { useEffect, useMemo, useRef, useState } from 'react'
import { getHistory, saveHistory } from '../services/analysisService'
import { aiAnswer, aiAvailable } from '../engines/aiEngine'
import Header from '../components/Header'
import ChatMessage from '../components/ChatMessage'
import { useDocuments } from '../context/DocumentsContext'
import { answerQuestion } from '../engines/questionEngine'

const SUGGESTIONS = [
  'De quoi parle ce document ?',
  'Quelles sont les dates importantes ?',
  'Quels sont les chiffres importants ?',
]

export default function Assistant() {
  const { documents, prepareDocuments, processingLabel } = useDocuments()
  const [selectedIds, setSelectedIds] = useState([])
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Posez une question sur vos documents. Je chercherai les passages utiles et j’indiquerai les sources.',
      source: 'Les réponses ne seront affichées que si elles peuvent être justifiées.',
      justified: true,
    },
  ])
  const [busy, setBusy] = useState(false)
  const end = useRef(null)
  const [aiStatus, setAiStatus] = useState('')
  const initializedSelection = useRef(false)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, busy])

  useEffect(() => {
    getHistory('conversation').then((saved) => saved && setMessages(saved.data)).catch(() => {})
  }, [])

  useEffect(() => {
    if (messages.length > 1) saveHistory('conversation', 'Conversation', messages, 'conversation').catch(() => {})
  }, [messages])

  useEffect(() => {
    const availableIds = documents.map((document) => document.id)

    if (!initializedSelection.current) {
      if (!availableIds.length) return
      initializedSelection.current = true
      setSelectedIds(availableIds)
      return
    }

    setSelectedIds((current) => current.filter((id) => availableIds.includes(id)))
  }, [documents])

  const selectedDocuments = useMemo(
    () => documents.filter((document) => selectedIds.includes(document.id)),
    [documents, selectedIds],
  )

  function toggleDocument(id) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  }

  async function ask(nextQuestion) {
    const cleaned = nextQuestion.trim()
    if (!cleaned || busy) return

    setBusy(true)
    setQuestion('')
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: 'user', text: cleaned, justified: true },
    ])

    try {
      if (!selectedDocuments.length) {
        setMessages((current) => [
          ...current,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            text: 'Sélectionnez au moins un document avant de poser une question.',
            justified: false,
          },
        ])
        return
      }

      const prepared = await prepareDocuments(selectedIds)
      const passages = prepared.flatMap((document) => document.extraction?.passages || [])
      const result = answerQuestion(cleaned, passages)
      const used = result.passages.length ? result.passages : passages.slice(0, 5)
      if (used.length) {
        const found = used.map((p) => p.text).slice(0, 3).join('\n\n')
        if (aiAvailable()) {
          try {
            result.answer = await aiAnswer(cleaned, used, setAiStatus, (partial) => setAiStatus(partial))
            result.justified = true
          } catch {
            result.answer = `L’IA n’a pas pu démarrer. Passages trouvés :\n${found}`
          }
        } else {
          result.answer = `L’IA ne fonctionne pas sur cet appareil. Passages trouvés :\n${found}`
        }
        result.passages = used
        result.sources = [...new Set(used.map((p) => (p.page ? `${p.documentName}, page ${p.page}` : p.documentName)))]
        setAiStatus('')
      }
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: result.answer,
          sources: result.sources,
          passages: result.passages,
          justified: result.justified,
        },
      ])
    } catch (error) {
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: 'assistant',
          text: error.message || 'La recherche dans les documents a échoué.',
          justified: false,
        },
      ])
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Header
        title="Assistant documentaire"
        subtitle="Des réponses construites à partir des passages retrouvés"
      />
      <div className="app-content">
        <div className="chat-layout">
          <details className="panel doc-choice">
            <summary>Documents consultés : {selectedIds.length} / {documents.length}</summary>
            {documents.length ? (
              <div className="document-picker">
                {documents.map((document) => (
                  <label key={document.id} className="picker-item">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(document.id)}
                      onChange={() => toggleDocument(document.id)}
                    />
                    <span>
                      {document.name}
                      <small>
                        {document.format}
                        {document.folderId ? ' · classé' : ''}
                      </small>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="muted">Aucun document disponible. Importez d’abord un fichier dans la bibliothèque.</p>
            )}
          </details>

          <section className="panel chat-panel">
            <div className="panel-header">
              <h3>Conversation</h3>
              <span className="badge">Réponses par IA</span>
            </div>
            <div className="chat-thread">
              {messages.map((message) => (
                <ChatMessage key={message.id} {...message} />
              ))}
              {busy && (aiStatus || processingLabel) ? (
                <ChatMessage role="assistant" text={aiStatus || processingLabel} justified />
              ) : null}
              <div ref={end} />
            </div>
            <div className="suggestion-row">
              {SUGGESTIONS.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => ask(suggestion)}
                  disabled={busy}
                >
                  {suggestion}
                </button>
              ))}
            </div>
            <form
              className="toolbar"
              style={{ marginTop: 16 }}
              onSubmit={(event) => {
                event.preventDefault()
                ask(question)
              }}
            >
              <label className="search-bar">
                <input
                  type="text"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  placeholder="Exemple : quelles sont les dates importantes ?"
                />
              </label>
              <button type="submit" className="btn btn-primary" disabled={busy}>
                {busy ? processingLabel || 'Lecture...' : 'Envoyer'}
              </button>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}
