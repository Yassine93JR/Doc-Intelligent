export async function extractPlainText(file) {
  const bytes = await file.arrayBuffer()
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    text = new TextDecoder('windows-1252').decode(bytes)
  }
  return {
    text: text.trim(),
    pages: [{ pageNumber: null, text: text.trim() }],
    scanned: false,
  }
}
