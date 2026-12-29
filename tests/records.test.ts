import { readFileSync, readdirSync } from 'node:fs'
import { beforeAll, describe, expect, it } from 'vitest'
import { newLife, perform, randomSetup, type Life } from '../src/engine'
import { summarize } from '../src/engine/systems/score'
import { readPast, toPast, upgrade, type PastLife } from '../src/save/format'
import { platesOf } from '../src/ui/Plates'
import { ALL, SORTS, holders, recOf, sifted, sorted, type Rec } from '../src/ui/records'

const end = (life: Life): PastLife => { const l = structuredClone(life); l.dead ??= summarize(l, 'old age'); return toPast(l) }
function live(seed: number): PastLife {
  const life = newLife(randomSetup(seed), seed)
  for (let i = 0; i < 900 && !life.dead; i++) perform(life, life.pending.length ? { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id } : { t: 'age' })
  return toPast(life)
}
let lives: PastLife[] = []
beforeAll(() => { lives = Array.from({ length: 8 }, (_, i) => live(300 + i)) }, 60_000)

describe('the record book', () => {
  it('reads every number off a finished life', () => {
    for (const p of lives) {
      const r = recOf(p)
      for (const k of ['score', 'net', 'peak', 'happy', 'kids', 'cars', 'homes', 'pay'] as const) expect(r[k], k).not.toBeNull()
      expect(r.peak!).toBeGreaterThanOrEqual(r.net! - 1)
      expect(r.cars).toBe(p.life.pastCars.length + p.life.garage.length)
      expect(r.at).toBeNull()
    }
  })
  it('sorts by anything, flips, and keeps unknown numbers last both ways', () => {
    const list = lives.map(recOf)
    list[2] = { ...list[2], homes: null, at: 5 }; list[4] = { ...list[4], at: 9 }
    for (const [key] of SORTS) for (const up of [false, true]) {
      const got = sorted(list, key, up).map(r => r[key])
      const known = got.filter((n): n is number => n !== null)
      expect(got.slice(0, known.length)).toEqual(known)
      expect(known).toEqual([...known].sort((a, b) => (up ? a - b : b - a)))
    }
    expect(sorted(list, 'at', false)[0].at).toBe(9)
  })
  it('filters by career, family and stars', () => {
    const list = lives.map(recOf).map((r, i) => ({ ...r, fav: i < 2, family: i % 2 ? 'Ada Reyes' : r.family }))
    expect(sifted(list, ALL)).toHaveLength(8)
    expect(sifted(list, { ...ALL, fav: true })).toHaveLength(2)
    expect(sifted(list, { ...ALL, family: 'Ada Reyes', fav: true })).toHaveLength(1)
    const g = list.find(r => r.group)!.group!
    expect(sifted(list, { ...ALL, group: g }).every(r => r.group === g)).toBe(true)
  })
  it('gives each record to whoever holds it, and to nobody for having none', () => {
    const list = lives.map(recOf)
    const top = holders(list)
    expect(top.score!.score).toBe(Math.max(...list.map(r => r.score!)))
    expect(top.age!.age).toBe(Math.max(...list.map(r => r.age)))
    const poor: Rec = { ...list[0], kids: 0, firm: null, net: -5000 }
    expect(holders([poor]).kids).toBeNull()
    expect(holders([poor]).firm).toBeNull()
    expect(holders([poor]).net).toBeNull()
  })
  it('shows a dash, never a guess, for what an old life did not keep', () => {
    const bare = { ...lives[0], id: 'bare', snapshots: lives[0].snapshots.map(({ happiness: _, ...s }) => s), summary: { careerPath: [{ careerId: 'gone_from_the_game', from: 20, to: 30 }] }, life: { setup: {}, career: {} } } as unknown as PastLife
    const r = recOf(bare)
    for (const k of ['peak', 'happy', 'kids', 'cars', 'homes', 'pay', 'at', 'group', 'firm'] as const) expect(r[k], k).toBeNull()
    expect(r.family).toBe(r.name)
    expect(platesOf(bare)).toEqual([])
  })
  it('opens lives saved by every version of the game', () => {
    for (const f of readdirSync('tests/fixtures')) {
      const { life } = JSON.parse(readFileSync(`tests/fixtures/${f}`, 'utf8'))
      // Past lives stay in the shape they ended in, so this one is not brought up to date first
      const dead = end(upgrade(structuredClone(life))).summary
      const old = { id: f, name: `${life.first} ${life.last}`, age: life.age, score: dead.score, netWorth: dead.finalNet, title: dead.topTitle, summary: dead, snapshots: life.snapshots, life } as PastLife
      const r = recOf(readPast([old])[0])
      expect(r.kids, f).not.toBeNull()
      expect(r.age).toBe(life.age)
    }
  })
  it('is quick with two hundred lives', () => {
    const many = Array.from({ length: 200 }, (_, i) => ({ ...lives[i % 8], id: `m${i}` }))
    const start = performance.now()
    const list = many.map(recOf)
    many.map(platesOf)
    holders(list)
    for (const [key] of SORTS) sorted(sifted(list, ALL), key, false)
    expect(performance.now() - start).toBeLessThan(700)
  })
})
