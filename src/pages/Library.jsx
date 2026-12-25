import { useMemo, useState } from 'react'
import { FolderOpen, FolderPlus, Upload } from 'lucide-react'
import Header from '../components/Header'
import SearchBar from '../components/SearchBar'
import PDFViewer from '../components/PDFViewer'
import DocumentCard from '../components/DocumentCard'
import { useDocuments } from '../context/DocumentsContext'

const FILTERS = ['Tous', 'PDF', 'DOCX', 'TXT', 'IMAGE']

export default function Library() {
  const {
    documents,
    folders,
    activeFolderId,
    setActiveFolderId,
    selectedDocument,
    selectedId,
    setSelectedId,
    importing,
    processingLabel,
    message,
    error,
    setError,
    openImportDialog,
    openReplaceDialog,
    importFiles,
    deleteDocument,
    moveDocument,
    createFolder,
    renameFolder,
    deleteFolder,
  } = useDocuments()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Tous')
  const [dragging, setDragging] = useState(false)
  const [folderName, setFolderName] = useState('')
  const [creatingFolder, setCreatingFolder] = useState(false)

  const visibleDocuments = useMemo(() => {
    return documents.filter((document) => {
      const matchesFolder =
        activeFolderId === 'all' ||
        (activeFolderId === 'none' && !document.folderId) ||
        document.folderId === activeFolderId
      const matchesFilter = filter === 'Tous' || document.format === filter
      const matchesQuery = document.name.toLowerCase().includes(query.trim().toLowerCase())
      return matchesFolder && matchesFilter && matchesQuery
    })
  }, [documents, activeFolderId, filter, query])

  const activeFolder = folders.find((folder) => folder.id === activeFolderId)

  function handleDrop(event) {
    event.preventDefault()
    setDragging(false)
    importFiles(event.dataTransfer.files)
  }

  async function handleCreateFolder(event) {
    event.preventDefault()
    try {
      await createFolder(folderName)
      setFolderName('')
      setCreatingFolder(false)
    } catch (folderError) {
      setError(folderError.message)
    }
  }

  async function handleRenameFolder() {
    const nextName = window.prompt('Nouveau nom du dossier', activeFolder?.name || '')
    if (!nextName) return
    try {
      await renameFolder(activeFolder.id, nextName)
    } catch (folderError) {
      setError(folderError.message)
    }
  }

  return (
    <>
      <Header
        title="Ma bibliothèque"
        subtitle="Importez, classez et prévisualisez vos documents"
      />
      <div className="app-content">
        <section className="page-intro">
          <div>
            <h2>Documents</h2>
            <p>Formats acceptés : PDF, DOCX, TXT et images (JPG, PNG, WEBP). Taille maximale : 100 Mo par fichier.</p>
          </div>
          <div className="filter-group">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setCreatingFolder((current) => !current)}
            >
              <FolderPlus size={16} />
              Nouveau dossier
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={openImportDialog}
              disabled={importing}
            >
              <Upload size={16} />
              {importing ? processingLabel || 'Import en cours...' : 'Importer un document'}
            </button>
          </div>
        </section>

        {message ? <p className="alert alert-success">{message}</p> : null}
        {error ? <p className="alert alert-error">{error}</p> : null}

        {creatingFolder ? (
          <form className="folder-form" onSubmit={handleCreateFolder}>
            <input
              value={folderName}
              onChange={(event) => setFolderName(event.target.value)}
              placeholder="Nom du dossier, par exemple Cours"
            />
            <button type="submit" className="btn btn-primary">Créer</button>
          </form>
        ) : null}

        <div className="folder-bar">
          <button
            type="button"
            className={`btn ${activeFolderId === 'all' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveFolderId('all')}
          >
            Tous les documents
          </button>
          <button
            type="button"
            className={`btn ${activeFolderId === 'none' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveFolderId('none')}
          >
            Sans dossier
          </button>
          {folders.map((folder) => (
            <button
              key={folder.id}
              type="button"
              className={`btn ${activeFolderId === folder.id ? 'btn-primary' : 'btn-ghost'}`}
              onClick={() => setActiveFolderId(folder.id)}
            >
              {folder.name}
            </button>
          ))}
        </div>

        {activeFolder ? (
          <div className="filter-group">
            <button type="button" className="btn btn-ghost" onClick={handleRenameFolder}>
              Renommer le dossier
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => deleteFolder(activeFolder.id)}
            >
              Supprimer le dossier
            </button>
          </div>
        ) : null}

        <div className="toolbar">
          <SearchBar
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher dans la bibliothèque"
          />
          <div className="filter-group">
            {FILTERS.map((item) => (
              <button
                key={item}
                type="button"
                className={`btn ${filter === item ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setFilter(item)}
              >
                {item === 'Tous' ? 'Tous les formats' : item}
              </button>
            ))}
          </div>
        </div>

        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onClick={openImportDialog}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <FolderOpen size={28} />
          <h3>Déposez vos fichiers ici</h3>
          <p className="muted">
            {activeFolder
              ? `Les fichiers importés iront dans « ${activeFolder.name} ».`
              : 'ou cliquez sur Importer pour choisir un PDF, un DOCX ou un TXT.'}
          </p>
        </div>

        {visibleDocuments.length ? (
          <div className="cards-grid">
            {visibleDocuments.map((document) => (
              <DocumentCard
                key={document.id}
                document={document}
                folders={folders}
                selected={document.id === selectedId}
                onSelect={setSelectedId}
                onReplace={openReplaceDialog}
                onDelete={deleteDocument}
                onMove={moveDocument}
              />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <h3>{documents.length ? 'Aucun document ne correspond' : 'Bibliothèque vide'}</h3>
            <p>
              {documents.length
                ? 'Modifiez la recherche, le dossier ou le filtre de format.'
                : 'Importez un premier fichier pour le retrouver ici.'}
            </p>
          </div>
        )}

        <PDFViewer document={selectedDocument} />
      </div>
    </>
  )
}
