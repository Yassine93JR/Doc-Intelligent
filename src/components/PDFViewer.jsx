import { useEffect, useRef, useState } from 'react'
import { useDocuments } from '../context/DocumentsContext'
import { FileText } from 'lucide-react'
import { convertWordToHtml } from '../engines/wordEngine'
import { renderPdfPage } from '../engines/pdfEngine'

export default function PDFViewer({ document }) {
  const { setSelectedId } = useDocuments()
  const canvasRef = useRef(null)
  const [page, setPage] = useState(1)
  const [pageCount, setPageCount] = useState(document?.pages || 1)
  const [textPreview, setTextPreview] = useState('')
  const [htmlPreview, setHtmlPreview] = useState('')
  const [previewError, setPreviewError] = useState('')

  const [imageUrl, setImageUrl] = useState('')

  useEffect(() => {
    if (document?.format !== 'IMAGE') return undefined
    const url = URL.createObjectURL(document.blob)
    setImageUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [document?.id, document?.blob])

  useEffect(() => {
    setPage(1)
    setPageCount(document?.pages || 1)
    setTextPreview('')
    setHtmlPreview('')
    setPreviewError('')
  }, [document?.id])

  useEffect(() => {
    let cancelled = false

    async function loadPreview() {
      if (!document?.blob) return

      try {
        if (document.format === 'PDF') {
          if (!document.pages) {
            setPreviewError(document.warning)
            return
          }

          const buffer = await document.blob.arrayBuffer()
          if (cancelled || !canvasRef.current) return
          const total = await renderPdfPage(buffer, page, canvasRef.current)
          if (!cancelled) setPageCount(total)
          return
        }

        if (document.format === 'TXT') {
          const text = await document.blob.text()
          if (!cancelled) setTextPreview(text)
          return
        }

        if (document.format === 'DOCX') {
          const html = await convertWordToHtml(document.blob)
          if (!cancelled) setHtmlPreview(html)
        }
      } catch {
        if (!cancelled) {
          setPreviewError('Impossible d’afficher l’aperçu de ce document.')
        }
      }
    }

    loadPreview()
    return () => {
      cancelled = true
    }
  }, [document, page])

  if (!document) {
    return (
      <div className="pdf-viewer">
        <div>
          <FileText size={28} />
          <p>Aucun document sélectionné</p>
        </div>
      </div>
    )
  }

  return (
    <section className="preview-panel">
      <button type="button" className="btn btn-primary close-preview" onClick={() => setSelectedId(null)}>← Retour à la liste</button>
      <div className="panel-header">
        <div>
          <h3>{document.name}</h3>
          <p className="muted">
            {document.format} · {document.sizeLabel}
            {document.pages ? ` · ${document.pages} page${document.pages > 1 ? 's' : ''}` : ''}
          </p>
        </div>
        {document.format === 'PDF' && document.pages ? (
          <div className="preview-pager">
            <button
              type="button"
              className="btn btn-ghost"
              disabled={page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Page précédente
            </button>
            <span>
              {page} / {pageCount}
            </span>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={page >= pageCount}
              onClick={() => setPage((current) => current + 1)}
            >
              Page suivante
            </button>
          </div>
        ) : null}
      </div>

      {previewError ? <p className="alert alert-error">{previewError}</p> : null}

      {document.format === 'PDF' && !previewError ? (
        <div className="pdf-canvas-wrap">
          <canvas ref={canvasRef} />
        </div>
      ) : null}

      {document.format === 'IMAGE' ? <img src={imageUrl} alt={document.name} style={{ maxWidth: '100%' }} /> : null}

      {document.extraction?.text ? (
        <details>
          <summary>Texte extrait</summary>
          <pre className="text-preview">{document.extraction.text}</pre>
          <button type="button" className="btn btn-ghost" onClick={() => navigator.clipboard.writeText(document.extraction.text)}>Copier le texte</button>
        </details>
      ) : null}

      {document.format === 'TXT' ? <pre className="text-preview">{textPreview}</pre> : null}

      {document.format === 'DOCX' ? (
        <div className="html-preview" dangerouslySetInnerHTML={{ __html: htmlPreview }} />
      ) : null}
    </section>
  )
}
