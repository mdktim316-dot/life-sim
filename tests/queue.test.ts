import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { NEWS } from '../src/engine/data'
import { news, say, uid } from '../src/engine/util'
import { pack } from '../src/save/format'
import { babySetup, nextAction } from './helpers'

async function game() {
  vi.resetModules()
  const store = await import('../src/ui/store')
  await store.boot()
  return store
}
beforeEach(() => {
  vi.stubGlobal('indexedDB', new IDBFactory())
  vi.stubGlobal('location', { hash: '', origin: 'x' })
  vi.stubGlobal('window', globalThis)
  const bag = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } }
  vi.stubGlobal('localStorage', bag())
  vi.stubGlobal('sessionStorage', bag())
})
const grown = () => { let l = newLife(babySetup(), 9); while (l.age < 30) l = step(l, nextAction(l)).state; while (l.pending.length) l = step(l, nextAction(l)).state; return l }
const words = (id: string) => Object.fromEntries([...NEWS.items[id].title.matchAll(/\{(\w+)\}/g)].map(m => [m[1], 'x']))
const card = (l: Life, title: string) => l.pending.push({ id: uid(l, 'p'), kind: 'strain', title, text: 'x', options: [{ id: 'keep', label: 'Keep going' }] })

describe('a pop-up that opens a page', () => {
  const linked = Object.entries(NEWS.items).filter(([, i]) => i.next)
  it('covers every one there is', () => expect(linked.length).toBeGreaterThan(10))
  it.each(linked.map(([id, i]) => [id, i.next![0]]))('%s goes to %s and nothing covers it until you leave', async (id, page) => {
    const s = await game()
    const life = grown()
    const at = life.log.length
    for (const n of [id, 'mateRetired']) { say(life, 'info', n); news(life, n, words(n)) }
    card(life, 'First')
    card(life, 'Second')
    s.importLife(pack(life))
    // The year is over, and both cards are still in line
    Object.assign(s.peek(), { due: [at, at + 1] })
    s.told()
    expect(s.peek().news).toBe(at)
    s.onward(page as never)
    const held = () => { const g = s.peek(); return g.news === null && !g.pop && g.held === g.life!.pending.length }
    expect(s.peek().stack.at(-1)!.id).toBe(page)
    expect(held()).toBe(true)
    // Going deeper, and doing something there, does not lose your place either
    s.open('goals')
    expect(s.act({ t: 'freeTime', value: 'rest' })).toBe(true)
    expect(held()).toBe(true)
    expect(s.peek().due).toEqual([at + 1])
    s.back()
    expect(held()).toBe(true)
    s.close()
    // Then the rest of the line, in order
    expect(s.peek().news).toBe(at + 1)
    expect(s.peek().held).toBe(0)
    s.popped()
    expect(s.peek().life!.pending.map(p => p.title)).toEqual(['First', 'Second'])
    expect(s.act({ t: 'choose', option: 'keep' })).toBe(true)
  })
  it('shows what is waiting before another year goes by', async () => {
    const s = await game()
    const life = grown()
    card(life, 'First')
    s.importLife(pack(life))
    s.onward('assets')
    const age = life.age
    expect(s.act({ t: 'age' })).toBe(false)
    expect(s.peek()).toMatchObject({ held: 0, stack: [] })
    expect(s.peek().life!.age).toBe(age)
  })
})
