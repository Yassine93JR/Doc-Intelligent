import { Upload } from 'lucide-react'
import { useDocuments } from '../context/DocumentsContext'
import logoMark from '../assets/logo-mark.png'

export default function Header({ title, subtitle }) {
  const { openImportDialog, importing, processingLabel } = useDocuments()

  return (
    <header className="header">
      <div className="header-copy">
        <img className="header-logo" src={logoMark} alt="" />
        <div>
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="btn btn-primary"
          onClick={openImportDialog}
          disabled={importing}
        >
          <Upload size={16} />
          {importing ? processingLabel || 'Import...' : 'Importer'}
        </button>
      </div>
    </header>
  )
}
