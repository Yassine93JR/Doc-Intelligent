import { openDatabase } from './database'

export async function saveHistory(type, title, data, id = crypto.randomUUID()) {
  const db = await openDatabase()
  await db.put('history', { id, type, title, data, date: new Date().toISOString() })
}

export async function listHistory() {
  const db = await openDatabase()
  return (await db.getAll('history')).sort((a, b) => b.date.localeCompare(a.date))
}

export async function getHistory(id) {
  return (await openDatabase()).get('history', id)
}

export async function deleteHistory(id) {
  await (await openDatabase()).delete('history', id)
}
