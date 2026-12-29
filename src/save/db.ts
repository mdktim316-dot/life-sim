// A thin wrapper around IndexedDB. If the browser blocks storage, the game still runs from memory.
import type { Life } from '../engine'
import { upgrade, type PastLife } from './format'

const NAME = 'life-sim'
let opening: Promise<IDBDatabase> | null = null

function open(): Promise<IDBDatabase> {
  opening ??= new Promise((ok, fail) => {
    const req = indexedDB.open(NAME, 1)
    req.onupgradeneeded = () => {
      req.result.createObjectStore('current')
      req.result.createObjectStore('past', { keyPath: 'id' })
    }
    req.onsuccess = () => ok(req.result)
    req.onerror = () => fail(req.error)
  })
  return opening
}
async function run<T>(store: string, mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((ok, fail) => {
    const tx = db.transaction(store, mode)
    const req = work(tx.objectStore(store))
    tx.oncomplete = () => ok(req.result)
    tx.onerror = tx.onabort = () => fail(tx.error ?? req.error)
  })
}

export async function loadCurrent(): Promise<Life | null> {
  const life = await run('current', 'readonly', s => s.get('life'))
  return life ? upgrade(life) : null
}
export const saveCurrent = (life: Life) => run('current', 'readwrite', s => s.put(life, 'life'))
export const clearCurrent = () => run('current', 'readwrite', s => s.delete('life'))
export const savePast = (past: PastLife) => run('past', 'readwrite', s => s.put(past))
export const deletePast = (id: string) => run('past', 'readwrite', s => s.delete(id))
export const loadPast = () => run<PastLife[]>('past', 'readonly', s => s.getAll())
