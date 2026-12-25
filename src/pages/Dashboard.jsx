import { useEffect, useState } from 'react'
import { deleteHistory, listHistory } from '../services/analysisService'
import { Link } from 'react-router-dom'
import {
  BookOpen,
  FileSearch,
  GitCompare,
  MessageSquareText,
  Sparkles,
  Files,
  Clock3,
  ShieldCheck,
} from 'lucide-react'
import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'

const modules = [
  {
    to: '/bibliotheque',
    title: 'Ma bibliothèque',
    text: 'Importer, classer et prévisualiser vos PDF, DOCX et TXT.',
    icon: BookOpen,
    tone: 'tone-teal',
  },
  {
    to: '/bibliotheque',
    title: 'Lecture et extraction',
    text: 'Extraire le texte, conserver les pages et détecter les scans.',
    icon: FileSearch,
    tone: 'tone-blue',
  },
  {
    to: '/assistant',
    title: 'Recherche intelligente',
    text: 'Retrouver les passages pertinents avec un classement BM25.',
    icon: Sparkles,
    tone: 'tone-amber',
  },
  {
    to: '/assistant',
    title: 'Assistant documentaire',
    text: 'Poser une question et obtenir une réponse sourcée.',
    icon: MessageSquareText,
    tone: 'tone-rose',
  },
  {
    to: '/analyse',
    title: 'Analyse documentaire',
    text: 'Résumés, dates, chiffres, mots-clés et fiches de révision.',
    icon: Sparkles,
    tone: 'tone-teal',
  },
  {
    to: '/comparaison',
    title: 'Comparaison',
    text: 'Identifier les points communs et les différences entre deux textes.',
    icon: GitCompare,
    tone: 'tone-blue',
  },
]

export default function Dashboard() {
  const { documents } = useDocuments()
  const [history, setHistory] = useState([])
  useEffect(() => { listHistory().then(setHistory).catch(() => {}) }, [])
  const pageCount = documents.reduce((total, document) => total + (document.pages || 0), 0)
  const stats = [
    { label: 'Documents', value: String(documents.length), icon: Files, tone: 'tone-teal' },
    { label: 'Pages indexées', value: String(pageCount), icon: BookOpen, tone: 'tone-blue' },
    { label: 'Analyses', value: String(history.filter((h) => h.type !== 'conversation').length), icon: Sparkles, tone: 'tone-amber' },
    { label: 'Conversations', value: String(history.filter((h) => h.type === 'conversation').length), icon: MessageSquareText, tone: 'tone-rose' },
  ]

  return (
    <>
      <Header
        title="Tableau de bord"
        subtitle="Vos documents, analysés localement dans le navigateur"
      />
      <div className="app-content">
        <section className="page-intro">
          <div>
            <h2>Bienvenue dans DOC INTELLIGENCE</h2>
            <p>
              Transformez vos documents en informations faciles à retrouver,
              comprendre, résumer et comparer.
            </p>
          </div>
          <Link to="/bibliotheque" className="btn btn-primary">
            Ouvrir la bibliothèque
          </Link>
        </section>

        <section className="stats-grid">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <article key={label} className="stat-card">
              <div className={`stat-icon ${tone}`}>
                <Icon size={18} />
              </div>
              <span>{label}</span>
              <strong>{value}</strong>
            </article>
          ))}
        </section>

        <section className="modules-grid">
          {modules.map(({ to, title, text, icon: Icon, tone }) => (
            <Link key={title} to={to} className="module-card">
              <div className={`module-icon ${tone}`}>
                <Icon size={18} />
              </div>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </Link>
          ))}
        </section>

        {history.length > 0 && (
          <section className="panel">
            <h3>Historique</h3>
            <ul className="plain-list">
              {history.slice(0, 10).map((h) => (
                <li key={h.id}>
                  {h.type} · {h.title} · {new Date(h.date).toLocaleString('fr-FR')}{' '}
                  <button type="button" className="btn btn-ghost" onClick={() => deleteHistory(h.id).then(listHistory).then(setHistory)}>Supprimer</button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="panel">
          <div className="panel-header">
            <h3>Activité récente</h3>
            <span className="badge">
              <Clock3 size={12} /> {documents.length ? `${documents.length} document(s)` : 'En attente d’import'}
            </span>
          </div>
          {documents.length ? (
            <div className="recent-list">
              {documents.slice(0, 5).map((document) => (
                <Link key={document.id} to="/bibliotheque" className="recent-item">
                  <strong>{document.name}</strong>
                  <span className="muted">
                    {document.format} · {document.sizeLabel}
                    {document.pages ? ` · ${document.pages} page${document.pages > 1 ? 's' : ''}` : ''}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <ShieldCheck size={28} />
              <h3>Aucun document pour le moment</h3>
              <p>
                Importez un premier fichier pour lancer l’extraction, la recherche
                et l’analyse. Tout restera stocké localement.
              </p>
              <Link to="/bibliotheque" className="btn btn-ghost">
                Aller à la bibliothèque
              </Link>
            </div>
          )}
        </section>
      </div>
    </>
  )
}
