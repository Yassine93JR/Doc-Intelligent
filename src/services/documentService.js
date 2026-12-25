import { extractPdfText, getPdfInfo } from '../engines/pdfEngine'
import { extractWordText } from '../engines/wordEngine'
import { extractPlainText } from '../engines/textEngine'
import { hasUsableText, ocrImage, ocrPdfFile } from '../engines/ocrEngine'
import { splitIntoPassages } from '../engines/searchEngine'
import { cleanPages } from '../engines/cleanText'
import { clearDatabase, openDatabase } from './database'

export const MAX_FILE_SIZE = 100 * 1024 * 1024
export const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.png', '.jpg', '.jpeg', '.webp']
export const ACCEPT_ATTRIBUTE = '.pdf,.docx,.txt,.png,.jpg,.jpeg,.webp,application/pdf,text/plain,application/vnd.openxmlformats-officedocument.wordprocessingml.document'

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}

export function getFileExtension(fileName) {
  const index = fileName.lastIndexOf('.')
  return index >= 0 ? fileName.slice(index).toLowerCase() : ''
}

export function getDocumentFormat(file) {
  const extension = getFileExtension(file.name)

  if (extension === '.pdf') return 'PDF'
  if (extension === '.docx') return 'DOCX'
  if (extension === '.txt') return 'TXT'
  if (extension === '.doc') return 'DOC'
  if (['.png', '.jpg', '.jpeg', '.webp'].includes(extension)) return 'IMAGE'
  return null
}

function createId() {
  return crypto.randomUUID()
}

async function extractContent(file, format, onProgress) {
  const raw = await extractRaw(file, format, onProgress)
  const pages = cleanPages(raw.pages)
  return { ...raw, pages, text: pages.map((p) => p.text).join('\n\n').trim() }
}

async function extractRaw(file, format, onProgress) {
  if (format === 'PDF') {
    const native = await extractPdfText(file)
    // Peu de texte sur une page : probablement une image (scan, photo, capture)
    const weak = native.pages.filter((p) => p.text.replace(/\s/g, '').length < 60).map((p) => p.pageNumber)
    if (!weak.length) return native

    const read = await ocrPdfFile(file, onProgress, weak)
    const pages = native.pages.map((p) => {
      const found = read.find((r) => r.pageNumber === p.pageNumber)
      return found && found.text.length > p.text.length ? found : p
    })
    const text = pages.map((p) => p.text).join('\n\n').trim()
    return { pages, text, scanned: !hasUsableText(text), ocr: true, pageCount: native.pageCount }
  }

  if (format === 'IMAGE') {
    const text = await ocrImage(file, onProgress)
    return { text, pages: [{ pageNumber: null, text }], scanned: !hasUsableText(text), ocr: true }
  }

  if (format === 'DOCX') {
    const { text } = await extractWordText(file)
    return {
      text: text.trim(),
      pages: [{ pageNumber: null, text: text.trim() }],
      scanned: false,
      ocr: false,
    }
  }

  return extractPlainText(file)
}

function needsExtraction(document) {
  const text = document.extraction?.text || ''
  const passages = document.extraction?.passages || []
  if (document.extraction?.version !== 3) return true
  if (passages.length && hasUsableText(text)) return false
  if (document.extraction?.ocrAttempted && !hasUsableText(text)) return false
  return true
}

async function buildDocumentRecord(file, existingId, folderId = null, onProgress) {
  const format = getDocumentFormat(file)

  if (!format) {
    throw new Error(`${file.name} : format non pris en charge. Utilisez PDF, DOCX, TXT ou une image.`)
  }

  if (format === 'DOC') {
    throw new Error(`${file.name} : les anciens fichiers .doc ne sont pas pris en charge.`)
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error(`${file.name} : le fichier dépasse la limite de 100 Mo.`)
  }

  let pages = null
  let warning = ''

  if (format === 'PDF') {
    const info = await getPdfInfo(file)
    pages = info.pages
    warning = info.error
  }

  const record = {
    id: existingId || createId(),
    name: file.name,
    format,
    mimeType: file.type || 'application/octet-stream',
    size: file.size,
    sizeLabel: formatBytes(file.size),
    pages,
    warning,
    folderId: folderId || null,
    importedAt: new Date().toISOString(),
    blob: file,
    extraction: null,
  }

  try {
    const extraction = await extractContent(file, format, onProgress)
    record.extraction = {
      ...extraction,
      version: 3,
      passages: splitIntoPassages(record, extraction),
      extractedAt: new Date().toISOString(),
    }
    if (extraction.ocr && hasUsableText(extraction.text)) {
      record.warning = 'Texte lu par OCR : vérifiez les noms et les chiffres.'
    } else if (extraction.scanned) {
      record.warning = record.warning || 'Document scanné ou sans texte exploitable.'
    }
    if (!record.pages && extraction.pageCount) {
      record.pages = extraction.pageCount
    }
  } catch {
    record.warning = record.warning || 'Le texte de ce document n’a pas pu être extrait.'
  }

  return record
}

async function hydratePdfMetadata(document, db) {
  if (document.format !== 'PDF' || document.pages || !document.blob) {
    return document
  }

  const info = await getPdfInfo(document.blob)
  const nextDocument = {
    ...document,
    pages: info.pages,
    warning: info.error,
  }
  await db.put('documents', nextDocument)
  return nextDocument
}

export async function ensureExtraction(document, onProgress) {
  if (!needsExtraction(document)) return document

  const db = await openDatabase()
  try {
    const extraction = await extractContent(document.blob, document.format, onProgress)
    const nextDocument = {
      ...document,
      extraction: {
        ...extraction,
        version: 3,
        passages: splitIntoPassages(document, extraction),
        extractedAt: new Date().toISOString(),
      },
      warning:
        extraction.ocr && hasUsableText(extraction.text)
          ? 'Texte lu par OCR : vérifiez les noms et les chiffres.'
          : extraction.scanned
            ? document.warning || 'Document scanné ou sans texte exploitable.'
            : document.warning,
    }
    await db.put('documents', nextDocument)
    return nextDocument
  } catch (error) {
    throw new Error(error.message || 'La lecture du document a échoué.')
  }
}

export async function listDocuments() {
  const db = await openDatabase()
  const documents = await db.getAll('documents')
  const hydrated = []

  for (const document of documents) {
    hydrated.push(await hydratePdfMetadata(document, db))
  }

  return hydrated.sort((a, b) => b.importedAt.localeCompare(a.importedAt))
}

export async function getDocument(id) {
  const db = await openDatabase()
  return db.get('documents', id)
}

export async function importDocuments(fileList, folderId = null, onProgress) {
  const files = Array.from(fileList || [])
  const imported = []
  const errors = []
  const db = await openDatabase()

  for (const file of files) {
    try {
      const record = await buildDocumentRecord(file, null, folderId, onProgress)
      await db.put('documents', record)
      imported.push(record)
    } catch (error) {
      errors.push(error.message)
    }
  }

  return { imported, errors }
}

export async function replaceDocument(id, file, onProgress) {
  const db = await openDatabase()
  const current = await db.get('documents', id)
  const record = await buildDocumentRecord(file, id, current?.folderId || null, onProgress)
  await db.put('documents', record)
  return record
}

export async function moveDocument(id, folderId) {
  const db = await openDatabase()
  const document = await db.get('documents', id)
  if (!document) {
    throw new Error('Document introuvable.')
  }

  const nextDocument = { ...document, folderId: folderId || null }
  await db.put('documents', nextDocument)
  return nextDocument
}

export async function deleteDocument(id) {
  const db = await openDatabase()
  await db.delete('documents', id)
}

export async function clearDocuments() {
  await clearDatabase()
}
