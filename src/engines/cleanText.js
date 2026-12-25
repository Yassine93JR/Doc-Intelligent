const LIGATURES = { 'ﬀ': 'ff', 'ﬁ': 'fi', 'ﬂ': 'fl', 'ﬃ': 'ffi', 'ﬄ': 'ffl' }

export function cleanText(text) {
  return String(text || '')
    .replace(/[ﬀ-ﬄ]/g, (c) => LIGATURES[c])
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad\u200b-\u200f\ue000-\uf8ff\ufffd]/g, '')
    .replace(/(\p{Ll})-\n(\p{Ll})/gu, '$1$2')
    .replace(/([-_=.|~*•·─—])(\s?\1){3,}/g, ' ')
    .replace(/^\s*[•▪◦●■►➢|¦]+\s*/gm, '')
    .split('\n')
    .filter((line) => line.trim() && !/^\s*(page\s*)?\d+(\s*(\/|sur)\s*\d+)?\s*$/i.test(line) && !/^[^\p{L}\p{N}]+$/u.test(line.trim()))
    .join('\n')
    .replace(/[^\S\n]+/g, ' ')
    .trim()
}

// Retire les en-têtes et pieds de page répétés
export function cleanPages(pages) {
  const list = pages.map((p) => ({ ...p, text: cleanText(p.text) }))
  const seen = new Map()
  const edges = (lines) => new Set([...lines.slice(0, 2), ...lines.slice(-2)])
  for (const p of list) for (const l of edges(p.text.split('\n'))) seen.set(l, (seen.get(l) || 0) + 1)
  const repeated = (l) => list.length > 2 && seen.get(l) > list.length * 0.6
  return list.map((p) => ({ ...p, text: p.text.split('\n').filter((l) => !repeated(l)).join('\n') }))
}
