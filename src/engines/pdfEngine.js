import { getDocument, GlobalWorkerOptions, PasswordException } from 'pdfjs-dist'
import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

GlobalWorkerOptions.workerSrc = workerSrc

let lastPassword = ''

export async function loadPdf(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data)
  const loadingTask = getDocument({
    data: bytes.slice(),
    ...Object.fromEntries(
      [['cMapUrl', 'cmaps'], ['standardFontDataUrl', 'standard_fonts'], ['wasmUrl', 'wasm'], ['iccUrl', 'iccs']].map(
        ([key, dir]) => [key, new URL(`./pdfjs/${dir}/`, document.baseURI).href],
      ),
    ),
  })
  let tried = false
  loadingTask.onPassword = (update) => {
    const password = !tried && lastPassword ? lastPassword : window.prompt('Ce PDF est protégé. Mot de passe :')
    tried = true
    if (password === null) {
      loadingTask.destroy()
      return
    }
    lastPassword = password
    update(password)
  }
  const pdf = await loadingTask.promise
  return { pdf, loadingTask }
}

async function closePdf(loadingTask) {
  if (loadingTask) {
    await loadingTask.destroy()
  }
}

export async function getPdfInfo(file) {
  let loadingTask

  try {
    const loaded = await loadPdf(await file.arrayBuffer())
    loadingTask = loaded.loadingTask
    return { pages: loaded.pdf.numPages, encrypted: false, error: '' }
  } catch (error) {
    if (error?.name === 'PasswordException' || error instanceof PasswordException) {
      return {
        pages: null,
        encrypted: true,
        error: 'Ce PDF est protégé par un mot de passe.',
      }
    }

    return {
      pages: null,
      encrypted: false,
      error: 'Impossible de lire ce PDF. Il est peut-être endommagé ou chiffré.',
    }
  } finally {
    await closePdf(loadingTask)
  }
}

export async function extractPdfText(file) {
  const { pdf, loadingTask } = await loadPdf(await file.arrayBuffer())

  try {
    const pages = []

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
      const page = await pdf.getPage(pageNumber)
      const content = await page.getTextContent()
      const text = content.items
        .map((item) => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : ''))
        .join('')
        .replace(/[^\S\n]+/g, ' ')
        .trim()

      pages.push({ pageNumber, text })
    }

    const text = pages.map((page) => page.text).join('\n\n').trim()
    const scanned = text.replace(/\s+/g, '').length < 8

    return {
      pages,
      text,
      scanned,
      ocr: false,
      pageCount: pdf.numPages,
    }
  } finally {
    await closePdf(loadingTask)
  }
}

export async function renderPdfPage(data, pageNumber, canvas, scale = 1.15) {
  const { pdf, loadingTask } = await loadPdf(data)

  try {
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale })
    const context = canvas.getContext('2d')

    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvasContext: context, viewport }).promise
    return pdf.numPages
  } finally {
    await closePdf(loadingTask)
  }
}
