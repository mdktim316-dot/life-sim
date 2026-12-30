// A thin wrapper around IndexedDB. If the browser blocks storage, the game still runs from memory.
import type { Life } from '../engine'
import { goodPast, readPast, upgrade, type PastLife } from './format'

const NAME = 'life-sim'
/** Lives that could not be opened sit next to the one in progress, under their own keys, exactly as they were found */
const KEPT = 'kept|'
let opening: Promise<IDBDatabase> | null = null

/** A life that is set aside. `raw` is untouched, whatever is wrong with it */
export interface Kept {
  key: string; at: number; why: string; raw: unknown
  /** It opens again, so it can be picked back up */
  opens: boolean
}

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

/** True once we know what is in the slot: a life that opened, or nothing. Until then nothing may land on top of it. */
let known = false
let slot = 0
/** Copies whatever is in the slot to a key of its own, then fills or empties the slot. All in one go, so a copy that fails leaves everything as it was. */
async function setAside(why: string, next?: Life): Promise<void> {
  const db = await open()
  await new Promise<void>((ok, fail) => {
    const tx = db.transaction('current', 'readwrite')
    const s = tx.objectStore('current')
    const req = s.get('life')
    req.onsuccess = () => {
      const at = Date.now()
      if (req.result) s.add({ at, why, raw: req.result }, `${KEPT}${at}-${slot++}`)
      if (next) s.put(next, 'life')
      else s.delete('life')
    }
    tx.oncomplete = () => ok()
    tx.onerror = tx.onabort = () => fail(tx.error ?? req.error)
  })
  known = true
}

const reason = (e: unknown) => (e instanceof Error ? e.message : 'It could not be read.')
/** The life in progress. One that does not open is set aside, and the slot is free for a new one. */
export async function loadCurrent(): Promise<Life | null> {
  known = false
  const raw = await run('current', 'readonly', s => s.get('life'))
  if (raw) {
    let life: Life
    try {
      life = upgrade(raw)
    } catch (e) {
      await setAside(reason(e))
      return null
    }
    known = true
    return life
  }
  known = true
  return null
}
export const saveCurrent = async (life: Life): Promise<unknown> => (known ? run('current', 'readwrite', s => s.put(life, 'life')) : setAside('It could not be read when the game opened.', life))
export const clearCurrent = async (): Promise<unknown> => (known ? run('current', 'readwrite', s => s.delete('life')) : setAside('It could not be read when the game opened.'))
/** Puts the life in the slot next to the damaged ones instead of dropping it. */
export const keepCurrent = (why: string, next?: Life) => setAside(why, next)

/** Everything set aside, newest first. Each one is tried again, since an update may be what it was waiting for. */
export async function loadKept(): Promise<Kept[]> {
  const db = await open()
  const rows = await new Promise<[string, { at: number; why: string; raw: unknown }][]>((ok, fail) => {
    const out: [string, any][] = []
    const tx = db.transaction('current', 'readonly')
    const req = tx.objectStore('current').openCursor()
    req.onsuccess = () => {
      const c = req.result
      if (!c) return
      if (String(c.key).startsWith(KEPT)) out.push([String(c.key), c.value])
      c.continue()
    }
    tx.oncomplete = () => ok(out)
    tx.onerror = tx.onabort = () => fail(tx.error ?? req.error)
  })
  return rows.map(([key, v]) => {
    let opens = true
    // A copy, because opening one brings it up to date in place
    try { upgrade(structuredClone(v.raw)) } catch { opens = false }
    return { key, at: v.at, why: v.why, raw: v.raw, opens }
  }).sort((a, b) => b.at - a.at)
}
export const dropKept = (key: string) => run('current', 'readwrite', s => s.delete(key))
/** Keeps a damaged life that came in with a file. */
export const addKept = (raw: unknown, why: string) => { const at = Date.now(); return run('current', 'readwrite', s => s.add({ at, why, raw }, `${KEPT}${at}-${slot++}`)) }

export const savePast = (past: PastLife) => run('past', 'readwrite', s => s.put(past))
export const deletePast = (id: string) => run('past', 'readwrite', s => s.delete(id))
/** Finished lives. One that is damaged is left where it is and handed back on its own, so it can still be exported. */
export async function loadPast(): Promise<{ past: PastLife[]; bad: unknown[] }> {
  const all = await run<unknown[]>('past', 'readonly', s => s.getAll())
  return { past: readPast(all.filter(goodPast)), bad: all.filter(p => !goodPast(p)) }
}
