import { openDatabase } from './database'

function createId() {
  return crypto.randomUUID()
}

export async function listFolders() {
  const db = await openDatabase()
  const folders = await db.getAll('folders')
  return folders.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
}

export async function createFolder(name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) {
    throw new Error('Le nom du dossier est obligatoire.')
  }

  const db = await openDatabase()
  const existing = await db.getAll('folders')
  if (existing.some((folder) => folder.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error('Un dossier porte déjà ce nom.')
  }

  const folder = {
    id: createId(),
    name: trimmed,
    createdAt: new Date().toISOString(),
  }

  await db.put('folders', folder)
  return folder
}

export async function renameFolder(id, name) {
  const trimmed = String(name || '').trim()
  if (!trimmed) {
    throw new Error('Le nom du dossier est obligatoire.')
  }

  const db = await openDatabase()
  const folder = await db.get('folders', id)
  if (!folder) {
    throw new Error('Dossier introuvable.')
  }

  const nextFolder = { ...folder, name: trimmed }
  await db.put('folders', nextFolder)
  return nextFolder
}

export async function deleteFolder(id) {
  const db = await openDatabase()
  const documents = await db.getAll('documents')

  for (const document of documents) {
    if (document.folderId === id) {
      await db.put('documents', { ...document, folderId: null })
    }
  }

  await db.delete('folders', id)
}
