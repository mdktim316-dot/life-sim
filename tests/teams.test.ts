import { describe, expect, it } from 'vitest'
import { EVENTS } from '../src/engine/data'
import { newLife, randomSetup, type Life } from '../src/engine'
import { resolveEvent } from '../src/engine/systems/events'
import { CHALLENGES, PLATES, challengeFor, factsOf, holds } from '../src/engine/plates'
import { check } from '../sim/bots'
import { playSport } from '../sim/sports'

const kids = [1, 2, 3, 4, 5, 6].map(i => playSport(i * 31, i % 2 ? 'basketball' : 'football', i % 3 === 0 && i % 2 === 1, 'max', 24, undefined, 'plain'))
const topic = new Map(EVENTS.map(e => [e.id, e.topic]))
const agesOf = (l: Life, t: string) => Object.entries(l.memory.seen).filter(([id]) => topic.get(id) === t).map(([, turn]) => turn)

describe('moments on a team', () => {
  it('come to people on teams, and never share a year with a school moment', () => {
    for (const l of kids) {
      const team = agesOf(l, 'team'), school = agesOf(l, 'school')
      expect(team.length).toBeGreaterThan(0)
      expect(new Set(team).size).toBe(team.length)
      expect(team.filter(t => school.includes(t))).toEqual([])
    }
  })
  it('never come to somebody who is not on one', () => {
    for (let i = 1; i <= 3; i++) {
      const l = playSport(i * 7, 'basketball', false, 'casual', 14)
      expect(l.sport.seasons.length).toBe(0)
      expect(agesOf(l, 'team')).toEqual([])
    }
  })
  it('always leave a door open for someone with no money', () => {
    for (const e of EVENTS.filter(e => e.topic === 'team')) expect(e.choices!.some(c => !c.cost && !c.when), e.id).toBe(true)
  })
})

describe('stories that go on for years', () => {
  const stories: [string, string][] = [['other', 'team'], ['keys', 'team'], ['sec', 'pro']]
  it('have four parts, each reached from every choice of the one before', () => {
    for (const [id, first] of stories) for (let part = 1; part <= 4; part++) {
      const e = EVENTS.find(x => x.id === `${id}_${part}`)!
      expect(e.topic).toBe(part === 1 ? first : undefined)
      const next = e.choices!.flatMap(c => c.outcomes.map(o => o.follow?.event))
      expect(next.every(n => n === (part < 4 ? `${id}_${part + 1}` : undefined)), e.id).toBe(true)
    }
  })
  it('really finish in a life, in order', () => {
    let done = 0
    for (let i = 1; i <= 9 && !done; i++) {
      const l = playSport(i * 17 + 5, 'basketball', false, 'hard', 50)
      const at = [1, 2, 3, 4].map(p => l.memory.seen[`other_${p}`] ?? l.memory.seen[`keys_${p}`])
      if (at.every(x => x !== undefined)) { done++; expect([...at].sort((a, b) => a - b)).toEqual(at) }
    }
    expect(done).toBe(1)
  })
})

describe('sports plates and challenges', () => {
  it('name facts that a life has', () => {
    const f = factsOf(kids[0])
    for (const x of [...PLATES.filter(p => p.group === 'sports'), ...CHALLENGES.slice(-2)]) for (const r of x.rules) expect(typeof f[r.fact], r.fact).toBe('number')
  })
  it('still give every challenge its week', () => {
    expect(new Set(CHALLENGES.map((_, w) => challengeFor(w).id)).size).toBe(CHALLENGES.length)
  })
  it('go to whoever did it, and to nobody who only watched', () => {
    const plate = (id: string, l: Life) => PLATES.find(p => p.id === id)!.rules.every(r => holds(factsOf(l), r))
    const star = playSport(39, 'football', false, 'max', 45)
    expect(plate('letterman', star)).toBe(true)
    expect(plate('full_ride', star)).toBe(true)
    expect(plate('drafted', star) || plate('undrafted', star)).toBe(true)
    expect(plate('drafted', star) && plate('undrafted', star)).toBe(false)
    expect(check(star)).toBeFalsy()
    const other = playSport(8, 'football', false, 'casual', 13)
    for (const p of PLATES.filter(p => p.group === 'sports')) expect(plate(p.id, other), p.id).toBe(false)
  })
})

describe('what a choice costs', () => {
  it('is what you pay, for every price on every card', () => {
    let priced = 0
    for (const e of EVENTS) for (const [i, c] of (e.choices ?? []).entries()) {
      if (c.cost === undefined) continue
      priced++
      if (c.outcomes.some(o => o.fx?.cash !== undefined || o.fx?.loan !== undefined || o.fx?.medical !== undefined)) continue
      const l = newLife(randomSetup(4), 4)
      l.age = 40
      l.money.cash = 1e6
      resolveEvent(l, e.id, String(i), { [`cost${i}`]: '5000' })
      expect(l.money.cash, `${e.id}: ${c.label}`).toBe(995000)
    }
    expect(priced).toBeGreaterThan(80)
  })
  it('only turns a profit where the words say so', () => {
    const up = EVENTS.flatMap(e => (e.choices ?? []).filter(c => c.cost !== undefined).flatMap(c => c.outcomes.filter(o => { const x = o.fx?.cash; return typeof x === 'number' ? x > 0 : typeof x === 'string' && !x.startsWith('-') }).map(() => e.id)))
    expect([...new Set(up)].sort()).toEqual(['eco_barbecue', 'eco_gas_line', 'hot_tip', 'owner_big_order', 'pro_teammate_restaurant', 'their_dream'])
  })
})
