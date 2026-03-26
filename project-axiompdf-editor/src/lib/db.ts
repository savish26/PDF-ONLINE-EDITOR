import { openDB, IDBPDatabase } from 'idb'

export interface RecentProject {
  id: string
  name: string
  size: number
  pageCount: number
  lastOpened: number
  thumbnail?: string // base64 of first page thumbnail
}

const DB_NAME = 'axiom-pdf'
const DB_VERSION = 1
const STORE = 'recent-projects'

let db: IDBPDatabase | null = null

async function getDB() {
  if (!db) {
    db = await openDB(DB_NAME, DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE)) {
          const store = database.createObjectStore(STORE, { keyPath: 'id' })
          store.createIndex('lastOpened', 'lastOpened')
        }
      },
    })
  }
  return db
}

export async function saveRecentProject(project: RecentProject): Promise<void> {
  const database = await getDB()
  await database.put(STORE, project)
  // Keep only last 10
  const all = await database.getAllFromIndex(STORE, 'lastOpened')
  if (all.length > 10) {
    const toDelete = all.slice(0, all.length - 10)
    for (const item of toDelete) {
      await database.delete(STORE, item.id)
    }
  }
}

export async function getRecentProjects(): Promise<RecentProject[]> {
  const database = await getDB()
  const all = await database.getAllFromIndex(STORE, 'lastOpened')
  return all.reverse()
}

export async function deleteRecentProject(id: string): Promise<void> {
  const database = await getDB()
  await database.delete(STORE, id)
}
