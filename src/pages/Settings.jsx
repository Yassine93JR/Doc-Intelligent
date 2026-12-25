import Header from '../components/Header'
import { useDocuments } from '../context/DocumentsContext'

export default function Settings() {
  const { documents, clearDocuments, message } = useDocuments()

  return (
    <>
      <Header
        title="Paramètres"
        subtitle="Données locales, confidentialité et préférences"
      />
      <div className="app-content">
        {message ? <p className="alert alert-success">{message}</p> : null}
        <div className="settings-grid">
          <article className="panel">
            <h3>Stockage local</h3>
            <p className="muted">
              Les documents sont conservés dans IndexedDB, uniquement dans ce navigateur.
              {` ${documents.length} document(s) actuellement enregistré(s).`}
            </p>
          </article>
          <article className="panel">
            <h3>Confidentialité</h3>
            <p className="muted">
              Aucun document n’est envoyé à un service d’intelligence artificielle externe.
            </p>
          </article>
          <article className="panel">
            <h3>Limites prévues</h3>
            <p className="muted">
              Les PDF scannés, protégés ou chiffrés demanderont un traitement particulier. Les PDF scannés sont lus par OCR (en français) ; les PDF protégés demandent leur mot de passe.
            </p>
          </article>
          <article className="panel">
            <h3>Gestion des données</h3>
            <p className="muted">
              Vous pouvez supprimer vos documents locaux depuis cette page.
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: 16 }}
              onClick={() => window.confirm('Effacer tous les documents et l’historique ?') && clearDocuments()}
            >
              Effacer les données locales
            </button>
          </article>
        </div>
      </div>
    </>
  )
}
