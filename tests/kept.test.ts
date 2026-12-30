import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { packRaw, unpackAll } from '../src/save/format'
import { babySetup, nextAction } from './helpers'

const bag = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
/** What the phone holds, straight from the database */
async function disk(): Promise<[string, any][]> {
  const db = await new Promise<IDBDatabase>((ok, fail) => { const r = indexedDB.open('life-sim', 1); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); r.onupgradeneeded = () => { r.result.createObjectStore('current'); r.result.createObjectStore('past', { keyPath: 'id' }) } })
  const s = db.transaction('current').objectStore('current')
  const get = <T>(r: IDBRequest<T>) => new Promise<T>(ok => { r.onsuccess = () => ok(r.result) })
  const [keys, values] = await Promise.all([get(s.getAllKeys()), get(s.getAll())])
  db.close()
  return keys.map((k, i) => [String(k), values[i]])
}
async function put(store: string, value: unknown, key?: string) {
  await disk()
  const db = await new Promise<IDBDatabase>(ok => { const r = indexedDB.open('life-sim', 1); r.onsuccess = () => ok(r.result) })
  await new Promise<void>(ok => { const tx = db.transaction(store, 'readwrite'); tx.objectStore(store).put(value, key); tx.oncomplete = () => ok() })
  db.close()
}
/** The game, opened fresh the way a reload does it */
async function game() {
  vi.resetModules()
  const store = await import('../src/ui/store')
  await store.boot()
  return store
}
const text = async (s: Awaited<ReturnType<typeof game>>) => JSON.parse(s.allSaves())
const older = (): Life => { let l = newLife(babySetup({ first: 'Mara' }), 9); for (let i = 0; i < 30; i++) l = step(l, nextAction(l)).state; return l }

beforeEach(async () => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('location', { hash: '', origin: 'x' })
  vi.stubGlobal('window', globalThis)
  vi.stubGlobal('localStorage', bag())
  vi.stubGlobal('sessionStorage', bag())
})

describe('a life that will not open', () => {
  it('is kept word for word when a new life starts', async () => {
    const bad = { ...older(), money: undefined, note: 'untouched' }
    await put('current', bad, 'life')
    let s = await game()
    expect((await text(s)).damaged[0].note).toBe('untouched')
    s.begin(babySetup({ first: 'New' }), 4)
    s.act({ t: 'age' })
    await s.saved()
    const rows = await disk()
    expect(rows.find(([k]) => k === 'life')![1].first).toBe('New')
    expect(rows.find(([k]) => k !== 'life')![1].raw).toEqual(bad)
    // And it is still there after closing the game, next to the new one
    s = await game()
    const all = await text(s)
    expect(all.life.first).toBe('New')
    expect(all.damaged).toHaveLength(1)
  })
  it('is not lost when it comes from a newer version', async () => {
    await put('current', { ...older(), saveVersion: 999 }, 'life')
    const s = await game()
    s.begin(babySetup(), 4)
    await s.saved()
    expect((await disk()).some(([k, v]) => k !== 'life' && v.raw.saveVersion === 999)).toBe(true)
  })
  it('does not hide the finished lives, and a damaged one of those stays put', async () => {
    await put('current', { broken: true }, 'life')
    await put('past', { id: 'x', name: 'Half a life' })
    const s = await game()
    expect((await text(s)).damaged).toHaveLength(2)
  })
  it('opens again later, and the life in progress trades places with it', async () => {
    const good = older()
    await put('current', { at: 1, why: 'x', raw: good }, 'kept|1-0')
    const s = await game()
    s.begin(babySetup({ first: 'New' }), 4)
    const { loadKept } = await import('../src/save/db')
    const [k] = await loadKept()
    expect(k.opens).toBe(true)
    s.reopen(k)
    await s.saved()
    const rows = await disk()
    expect(rows.find(([key]) => key === 'life')![1].first).toBe('Mara')
    expect(rows.filter(([key]) => key !== 'life').map(([, v]) => v.raw.first)).toEqual(['New'])
  })
  it('is kept when it opens but breaks the main screen', async () => {
    await put('current', older(), 'life')
    let s = await game()
    s.go('play')
    s.broke(new Error('no'))
    s = await game()
    s.begin(babySetup({ first: 'New' }), 4)
    await s.saved()
    expect((await disk()).filter(([k]) => k !== 'life').map(([, v]) => v.raw.first)).toEqual(['Mara'])
  })
  it('exports to a file that can be tried again', () => {
    const good = older()
    expect(unpackAll(packRaw(good)).life).toEqual(good)
    expect(() => unpackAll(packRaw({ first: 'A' }))).toThrow()
    expect(unpackAll(JSON.stringify({ app: 'life-sim', life: { first: 'A' }, past: [], damaged: [{ first: 'B' }] })).damaged).toHaveLength(2)
  })
})
