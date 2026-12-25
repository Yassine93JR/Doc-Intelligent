import { openDB } from 'idb'

const DB_NAME = 'doc-intelligence'
const DB_VERSION = 3

let databasePromise

export function openDatabase() {
  if (!databasePromise) {
    databasePromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('documents')) {
          const store = db.createObjectStore('documents', { keyPath: 'id' })
          store.createIndex('importedAt', 'importedAt')
          store.createIndex('name', 'name')
        }

        if (!db.objectStoreNames.contains('folders')) {
          const folders = db.createObjectStore('folders', { keyPath: 'id' })
          folders.createIndex('name', 'name')
        }

        if (!db.objectStoreNames.contains('history')) {
          db.createObjectStore('history', { keyPath: 'id' })
        }
      },
    })
  }

  return databasePromise
}

export async function clearDatabase() {
  const db = await openDatabase()
  await db.clear('documents')
  await db.clear('folders')
  await db.clear('history')
}
