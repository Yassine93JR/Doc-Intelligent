import { buildExtractiveSummary } from './summaryEngine'
// IA locale (WebLLM) : le modèle est téléchargé une fois, les documents ne quittent pas l'appareil
// q4f16 exige « shader-f16 », absent de nombreux téléphones : q4f32 sert alors de repli
async function pickModel() {
  const adapter = await navigator.gpu.requestAdapter()
  if (!adapter) throw new Error('Aucun processeur graphique utilisable.')
  return `Llama-3.2-1B-Instruct-q4f${adapter.features.has('shader-f16') ? 16 : 32}_1-MLC`
}
let enginePromise

export const aiAvailable = () => Boolean(navigator.gpu)

function load(onProgress) {
  enginePromise ||= Promise.all([import('@mlc-ai/web-llm'), pickModel()])
    .then(([{ CreateWebWorkerMLCEngine }, MODEL]) => CreateWebWorkerMLCEngine(new Worker(new URL('./aiWorker.js', import.meta.url), { type: 'module' }), MODEL, {
      initProgressCallback: (p) => onProgress?.(`Chargement de l’IA : ${Math.round(p.progress * 100)} %`),
    }))
    .catch((error) => { enginePromise = null; throw error })
  return enginePromise
}

async function ask(prompt, onProgress, onText, max = 250) {
  const engine = await load(onProgress)
  onProgress?.('L’IA rédige…')
  const stream = await engine.chat.completions.create({
    temperature: 0.2,
    max_tokens: max,
    stream: true,
    messages: [
      { role: 'system', content: 'Réponds en français clair et court, en texte simple sans Markdown ni LaTeX. Utilise uniquement le texte fourni et n’invente rien.' },
      { role: 'user', content: prompt },
    ],
  })
  let text = ''
  for await (const chunk of stream) {
    text += chunk.choices[0]?.delta?.content || ''
    onText?.(text.replace(/\*\*|^#+\s*|\$/gm, ''))
  }
  return text.replace(/\*\*|^#+\s*|\$/gm, '').trim()
}

// Un seul passage de l'IA, sur les phrases clés réparties dans tout le document
export function aiSummary(text, onProgress, onText) {
  const blocks = text.match(/[\s\S]{1,3000}(?=\s|$)|[\s\S]{1,3000}/g) || []
  const perBlock = Math.max(1, Math.round(20 / blocks.length))
  const source = text.length > 4000 ? blocks.map((b) => buildExtractiveSummary(b, perBlock).summary).join('\n').slice(0, 4500) : text
  return ask(`Fais une fiche de révision courte : le sujet, les points essentiels, ce qu’il faut retenir.\n\n${source}`, onProgress, onText, 450)
}

export function aiAnswer(question, passages, onProgress, onText) {
  const context = passages.slice(0, 3).map((p) => p.text).join('\n\n')
  return ask(`Texte :\n${context}\n\nQuestion : ${question}\nRéponds directement. Si le texte ne permet pas de répondre, dis-le.`, onProgress, onText)
}

export function aiCompare(a, b, onProgress) {
  return ask(`Explique simplement les différences entre ces deux documents, puis leurs points communs.\n\nDocument A :\n${a.slice(0, 3000)}\n\nDocument B :\n${b.slice(0, 3000)}`, onProgress)
}

