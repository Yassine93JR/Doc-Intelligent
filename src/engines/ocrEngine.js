import { createWorker } from 'tesseract.js'
import { loadPdf } from './pdfEngine'

let workerPromise

function assetUrl(path) {
  return new URL(`.${path}`, document.baseURI).href
}

function createOcrWorker(onProgress) {
  return createWorker(['fra', 'eng'], 1, {
    workerPath: assetUrl('/tesseract/worker.min.js'),
    corePath: assetUrl('/tesseract/core'),
    langPath: assetUrl('/tesseract/lang'),
    gzip: true,
    workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && onProgress?.({ status: 'ocr', progress: m.progress }),
  })
}

async function getWorker(onProgress) {
  workerPromise ||= createOcrWorker(onProgress).catch((error) => {
    workerPromise = null
    throw error
  })
  return workerPromise
}

function renderPageToCanvas(page) {
  const baseViewport = page.getViewport({ scale: 1 })
  const scale = Math.min(2.5, 1600 / baseViewport.width)
  const viewport = page.getViewport({ scale })
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  canvas.width = viewport.width
  canvas.height = viewport.height
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  return page.render({ canvasContext: context, viewport }).promise.then(() => canvas)
}

const clean = (text) => String(text || '').replace(/[^\S\n]+/g, ' ').trim()

export async function ocrImage(file, onProgress) {
  const worker = await getWorker(onProgress)
  const result = await worker.recognize(file, { rotateAuto: true })
  return clean(result.data?.text)
}

// pageNumbers : seules les pages sans texte passent par l'OCR
export async function ocrPdfFile(file, onProgress, pageNumbers) {
  const { pdf, loadingTask } = await loadPdf(await file.arrayBuffer())
  const pages = []

  try {
    onProgress?.({
      status: 'ocr-start',
      page: 0,
      total: pdf.numPages,
      message: 'Préparation de la lecture OCR…',
    })

    const first = await getWorker(onProgress)
    // Sur ordinateur, un second lecteur traite les pages en parallèle
    const extra = pageNumbers.length > 3 && navigator.hardwareConcurrency >= 8 ? await createOcrWorker().catch(() => null) : null
    const queue = [...pageNumbers]
    let done = 0

    const run = async (worker) => {
      while (queue.length) {
        const pageNumber = queue.shift()
        try {
          const page = await pdf.getPage(pageNumber)
          const canvas = await renderPageToCanvas(page)
          const result = await worker.recognize(canvas, { rotateAuto: true })
          canvas.width = 0 // libère la mémoire
          pages.push({ pageNumber, text: clean(result.data?.text) })
        } catch {
          pages.push({ pageNumber, text: '' }) // une page illisible ne bloque pas le reste
        }
        done += 1
        onProgress?.({ message: `Lecture des scans : ${done} / ${pageNumbers.length} pages` })
      }
    }

    try {
      await Promise.all([first, extra].filter(Boolean).map(run))
    } finally {
      await extra?.terminate()
    }

    return pages
  } finally {
    await loadingTask.destroy()
  }
}

export function hasUsableText(text) {
  return String(text || '').replace(/\s+/g, '').length >= 8
}
