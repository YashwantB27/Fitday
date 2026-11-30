import { openDB, IDBPDatabase } from 'idb'

export interface OfflineMutation {
  clientId: string
  type: 'SET_LOG' | 'SESSION_FINISH'
  timestamp: number
  payload: Record<string, unknown>
}

const DB_NAME = 'fitday-offline'
const STORE_NAME = 'mutations'

let dbPromise: Promise<IDBPDatabase> | null = null

function getDB() {
  if (typeof window === 'undefined') return null
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, 1, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'clientId' })
        }
      },
    })
  }
  return dbPromise
}

export async function enqueueMutation(mutation: OfflineMutation): Promise<void> {
  const db = await getDB()
  if (!db) return
  await db.put(STORE_NAME, mutation)
}

export async function getPendingMutations(): Promise<OfflineMutation[]> {
  const db = await getDB()
  if (!db) return []
  const all = await db.getAll(STORE_NAME)
  return all.sort((a, b) => a.timestamp - b.timestamp)
}

export async function clearMutations(clientIds: string[]): Promise<void> {
  const db = await getDB()
  if (!db) return
  const tx = db.transaction(STORE_NAME, 'readwrite')
  for (const id of clientIds) {
    await tx.store.delete(id)
  }
  await tx.done
}

export async function getPendingCount(): Promise<number> {
  const db = await getDB()
  if (!db) return 0
  return db.count(STORE_NAME)
}

