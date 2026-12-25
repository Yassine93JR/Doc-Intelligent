import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ACCEPT_ATTRIBUTE,
  clearDocuments,
  deleteDocument,
  ensureExtraction,
  importDocuments,
  listDocuments,
  moveDocument,
  replaceDocument,
} from '../services/documentService'
import {
  createFolder,
  deleteFolder,
  listFolders,
  renameFolder,
} from '../services/folderService'

const DocumentsContext = createContext(null)

export function DocumentsProvider({ children }) {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const replaceIdRef = useRef(null)
  const [documents, setDocuments] = useState([])
  const [folders, setFolders] = useState([])
  const [activeFolderId, setActiveFolderId] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [processingLabel, setProcessingLabel] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  function handleProgress(event) {
    if (event?.message) setProcessingLabel(event.message)
  }

  async function refreshLibrary(nextSelectedId) {
    const [nextDocuments, nextFolders] = await Promise.all([listDocuments(), listFolders()])
    setDocuments(nextDocuments)
    setFolders(nextFolders)

    if (nextSelectedId) {
      setSelectedId(nextSelectedId)
      return
    }

    if (selectedId && !nextDocuments.some((document) => document.id === selectedId)) {
      setSelectedId(nextDocuments[0]?.id || null)
    }
  }

  useEffect(() => {
    refreshLibrary()
      .catch(() => setError('Impossible de charger la bibliothèque locale.'))
      .finally(() => setLoading(false))
  }, [])

  function currentImportFolderId() {
    return activeFolderId !== 'all' && activeFolderId !== 'none' ? activeFolderId : null
  }

  async function handleImport(fileList) {
    if (!fileList?.length) return

    setImporting(true)
    setError('')
    setMessage('')

    try {
      const { imported, errors } = await importDocuments(fileList, currentImportFolderId(), handleProgress)
      await refreshLibrary(imported[0]?.id)

      if (imported.length) {
        setMessage(
          imported.length === 1
            ? `${imported[0].name} a été importé.`
            : `${imported.length} documents ont été importés.`,
        )
        navigate('/bibliotheque')
      }

      if (errors.length) {
        setError(errors.join(' '))
      }
    } catch (importError) {
      setError(importError.message || 'L’import a échoué.')
    } finally {
      setImporting(false)
      setProcessingLabel('')
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleReplace(file) {
    const id = replaceIdRef.current
    if (!id || !file) return

    setImporting(true)
    setError('')
    setMessage('')

    try {
      const record = await replaceDocument(id, file, handleProgress)
      await refreshLibrary(record.id)
      setMessage(`${record.name} a remplacé le document précédent.`)
    } catch (replaceError) {
      setError(replaceError.message || 'Le remplacement a échoué.')
    } finally {
      setImporting(false)
      setProcessingLabel('')
      replaceIdRef.current = null
      if (replaceInputRef.current) replaceInputRef.current.value = ''
    }
  }

  async function handleDelete(id) {
    await deleteDocument(id)
    await refreshLibrary()
    setMessage('Document supprimé.')
  }

  async function handleMove(id, folderId) {
    await moveDocument(id, folderId)
    await refreshLibrary(id)
    setMessage('Document déplacé.')
  }

  async function handleCreateFolder(name) {
    const folder = await createFolder(name)
    await refreshLibrary()
    setActiveFolderId(folder.id)
    setMessage(`Dossier « ${folder.name} » créé.`)
    return folder
  }

  async function handleRenameFolder(id, name) {
    await renameFolder(id, name)
    await refreshLibrary()
    setMessage('Dossier renommé.')
  }

  async function handleDeleteFolder(id) {
    await deleteFolder(id)
    if (activeFolderId === id) setActiveFolderId('all')
    await refreshLibrary()
    setMessage('Dossier supprimé. Les documents ont été conservés.')
  }

  async function handleClear() {
    await clearDocuments()
    setDocuments([])
    setFolders([])
    setSelectedId(null)
    setActiveFolderId('all')
    setMessage('Toutes les données locales ont été effacées.')
  }

  async function prepareDocuments(documentIds) {
    const selected = documents.filter((document) => documentIds.includes(document.id))
    const prepared = []

    for (const document of selected) {
      prepared.push(await ensureExtraction(document, handleProgress))
    }

    setProcessingLabel('')
    await refreshLibrary()
    return prepared
  }

  const value = useMemo(
    () => ({
      documents,
      folders,
      activeFolderId,
      selectedId,
      selectedDocument: documents.find((document) => document.id === selectedId) || null,
      loading,
      importing,
      processingLabel,
      message,
      error,
      setSelectedId,
      setActiveFolderId,
      setMessage,
      setError,
      openImportDialog: () => fileInputRef.current?.click(),
      openReplaceDialog: (id) => {
        replaceIdRef.current = id
        replaceInputRef.current?.click()
      },
      importFiles: handleImport,
      deleteDocument: handleDelete,
      moveDocument: handleMove,
      createFolder: handleCreateFolder,
      renameFolder: handleRenameFolder,
      deleteFolder: handleDeleteFolder,
      clearDocuments: handleClear,
      prepareDocuments,
    }),
    [documents, folders, activeFolderId, selectedId, loading, importing, processingLabel, message, error],
  )

  return (
    <DocumentsContext.Provider value={value}>
      {children}
      <input
        ref={fileInputRef}
        className="sr-only"
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        multiple
        onChange={(event) => handleImport(event.target.files)}
      />
      <input
        ref={replaceInputRef}
        className="sr-only"
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        onChange={(event) => handleReplace(event.target.files?.[0])}
      />
    </DocumentsContext.Provider>
  )
}

export function useDocuments() {
  const context = useContext(DocumentsContext)
  if (!context) {
    throw new Error('useDocuments doit être utilisé dans DocumentsProvider.')
  }
  return context
}
