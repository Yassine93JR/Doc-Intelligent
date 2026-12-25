import { FileText, RefreshCw, Trash2 } from 'lucide-react'

export default function DocumentCard({
  document,
  folders,
  selected,
  onSelect,
  onReplace,
  onDelete,
  onMove,
}) {
  return (
    <article className={`document-card${selected ? ' selected' : ''}`}>
      <button type="button" className="document-card-select" onClick={() => onSelect(document.id)}>
        <div className="document-card-top">
          <div className="stat-icon tone-teal">
            <FileText size={18} />
          </div>
          <span className="badge">{document.format}</span>
        </div>
        <div>
          <h3>{document.name}</h3>
          <p className="muted">
            Importé le {new Date(document.importedAt).toLocaleString('fr-FR')}
          </p>
        </div>
        <div className="document-meta">
          <span>{document.sizeLabel}</span>
          {document.pages ? (
            <span>{`${document.pages} page${document.pages > 1 ? 's' : ''}`}</span>
          ) : (
            <span>Pages non disponibles</span>
          )}
          {document.extraction?.ocr && !document.extraction?.scanned ? <span>Lu par OCR</span> : null}
          {document.extraction?.scanned ? <span>Scan sans texte</span> : null}
        </div>
      </button>
      <label className="folder-select">
        Dossier
        <select
          value={document.folderId || ''}
          onChange={(event) => onMove(document.id, event.target.value || null)}
        >
          <option value="">Sans dossier</option>
          {folders.map((folder) => (
            <option key={folder.id} value={folder.id}>
              {folder.name}
            </option>
          ))}
        </select>
      </label>
      <div className="document-card-actions">
        <button type="button" className="btn btn-ghost" onClick={() => onReplace(document.id)}>
          <RefreshCw size={14} />
          Remplacer
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => onDelete(document.id)}>
          <Trash2 size={14} />
          Supprimer
        </button>
      </div>
    </article>
  )
}
