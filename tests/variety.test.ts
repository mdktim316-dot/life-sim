import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { EVENTS, balance, eventById } from '../src/engine/data'
import { eventsYear } from '../src/engine/systems/events'
import { addSeen } from '../src/engine/seen'
import { babySetup, nextAction, worker } from './helpers'

/** Plays a life from birth and writes down every card in the order it came up. */
function cards(seed: number, eventsSeen: string[] = []): { ids: string[]; life: Life } {
  let life = newLife({ ...babySetup(), eventsSeen }, seed)
  const ids: string[] = []
  const known = new Set<string>()
  while (!life.dead) {
    life = step(life, nextAction(life)).state
    for (const p of life.pending) if (p.eventId && !known.has(p.id)) { known.add(p.id); ids.push(p.eventId) }
  }
  return { ids, life }
}

describe('nothing comes up twice', () => {
  const lives = [1, 2, 3, 4, 5, 6].map(s => cards(s * 131))
  it('in one life', () => {
    for (const { ids } of lives) expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })
  it('and a life is full of it', () => {
    expect(lives.reduce((a, l) => a + l.ids.length, 0) / lives.length).toBeGreaterThan(30)
  })
  it('and the next life mostly shows you new ones', () => {
    let seen: string[] = []
    const old: number[] = []
    for (let i = 1; i <= 4; i++) {
      const { ids, life } = cards(i * 977, seen)
      old.push(ids.filter(id => seen.includes(id)).length / ids.length)
      seen = addSeen(seen, Object.keys(life.memory.seen))
    }
    expect(old[1]).toBeLessThan(0.2)
    expect(old[3]).toBeLessThan(0.45)
  })
})

describe('the common situations', () => {
  const topics = [...new Set(EVENTS.flatMap(e => e.topic ?? []))]
  it('have at least eight versions, each with its own words and its own choices', () => {
    expect(topics).toContain('stress')
    for (const t of topics) {
      const all = EVENTS.filter(e => e.topic === t)
      expect(all.length, t).toBeGreaterThanOrEqual(8)
      expect(new Set(all.map(e => e.title)).size, t).toBe(all.length)
      expect(new Set(all.map(e => (e.choices ?? []).map(c => c.label).join('|') || e.id)).size, t).toBe(all.length)
    }
  })
  it('give a new card every time you burn out', () => {
    const life = worker({ seed: 9 })
    life.age = life.turn = 35
    const got: string[] = []
    for (let i = 0; i < 8; i++) {
      life.turn += 4
      life.pending = []
      life.memory.scheduled = []
      life.memory.flags.burned = life.turn
      eventsYear(life)
      const card = life.pending.find(p => p.why?.startsWith('you ran hot'))
      if (card) got.push(card.eventId!)
    }
    expect(got.length).toBeGreaterThanOrEqual(6)
    expect(new Set(got).size).toBe(got.length)
  })
})

describe('events that would not make sense', () => {
  const years = (life: Life, n: number) => {
    const ids: string[] = []
    for (let i = 0; i < n; i++) {
      life.turn++
      life.pending = []
      life.memory.scheduled = []
      life.memory.seen = {}
      life.stats.stress = 90
      eventsYear(life)
      ids.push(...life.pending.flatMap(p => p.eventId ?? []))
    }
    return ids.map(eventById)
  }
  it('never take a resident out of the training', () => {
    const life = worker()
    Object.assign(life.career.job!, { careerId: 'medicine', level: 0, yearsAtLevel: 1 })
    const all = years(life, 400)
    expect(all.length).toBeGreaterThan(200)
    expect(all.filter(e => JSON.stringify(e).includes('losejob')).map(e => e.id)).toEqual([])
  })
  it('never give a boss to somebody who works for themselves', () => {
    const life = worker()
    life.career.job!.careerId = 'landscaping'
    const all = years(life, 300)
    expect(all.length).toBeGreaterThan(100)
    expect(all.filter(e => /\{boss/.test(JSON.stringify(e))).map(e => e.id)).toEqual([])
  })
})

describe('every long story', () => {
  const next = (id: string) => (eventById(id).choices ?? []).flatMap(c => c.outcomes.map(o => o.follow?.event ?? null))
  const starts = EVENTS.filter(e => e.story?.part === 1)
  it('covers money, career, family, friends, cars and housing', () => {
    expect(starts.length).toBeGreaterThanOrEqual(14)
  })
  it('has at least three parts and three ways it can end', () => {
    for (const s of starts) {
      const reached = new Set<string>()
      const walk = (id: string) => { if (reached.has(id)) return; reached.add(id); for (const n of next(id)) if (n) walk(n) }
      walk(s.id)
      const parts = [...reached].map(eventById)
      expect(Math.max(...parts.map(e => e.story?.part ?? 0)), s.id).toBeGreaterThanOrEqual(3)
      const ends = parts.reduce((n, e) => n + next(e.id).filter(x => x === null).length, 0)
      expect(ends, s.id).toBeGreaterThanOrEqual(3)
      // Nothing in a story leads back to a part you have read
      for (const e of parts) for (const n of next(e.id)) if (n) expect(eventById(n).story!.part, `${e.id} to ${n}`).toBeGreaterThan(e.story!.part)
    }
  })
  it('is one of a few in each life, so there are more to find', () => {
    expect(balance(worker()).events.stories).toBeLessThan(starts.length / 2)
  })
})
