// Grandkids, sons-in-law and daughters-in-law: people you can see, call and, one day, be married to.
import { describe, expect, it } from 'vitest'
import { heirSetup, newLife, perform, type Life, type Person } from '../src/engine'
import { inLawOf, joinInLaw, mateOf, nameFamily, roleName, spouseOf } from '../src/engine/systems/people'
import { knowsWorth, worthOf } from '../src/engine/systems/worth'
import { migrations, pack, unpack } from '../src/save/format'
import { babySetup } from './helpers'
import { PATHS, WEALTHS, playLife } from '../sim/bots'

const kid = (more: Partial<Person> = {}): Person => ({
  id: 'k1', role: 'child', name: 'Jamie Person', pronoun: 'he', age: 34, rel: 60, alive: true, trait: 'kind', work: { careerId: 'nursing', level: 1, pay: 82000 },
  kid: { other: null, from: 'birth', raise: 'steady', custody: 'full', stats: { health: 70, happiness: 66, smarts: 64, looks: 55, discipline: 62 }, fund: 0, degree: 'Ohio State University', debt: 20000 }, ...more,
})
const old = (...people: Person[]): Life => {
  const life = newLife(babySetup(), 31)
  Object.assign(life, { age: 62, turn: 62 })
  life.people = people
  return life
}

describe('the next generation', () => {
  it('turns the names in an old save into people, once', () => {
    const life = old(kid({ mate: 'Olivia Smith', little: ['Maya', 'Theo'] }), { id: 'g', role: 'grandchild', name: 'Maya Person', pronoun: 'she', age: 3, rel: 70, alive: true, trait: 'kind', of: 'k1' })
    const first = migrations[16](life) as Life
    const law = inLawOf(first, { id: 'k1' })!
    expect(law.name).toBe('Olivia Smith')
    expect(roleName(law)).toBe('Daughter-in-law')
    expect(law.age).toBeGreaterThanOrEqual(21)
    expect(first.people.filter(p => p.role === 'grandchild').map(p => p.name)).toEqual(['Maya Person', 'Theo Person'])
    expect(first.people.find(p => p.id === 'g')!.age).toBe(3)
    const before = JSON.stringify(first)
    nameFamily(first)
    expect(JSON.stringify(first)).toBe(before)
    expect(JSON.stringify(unpack(pack(unpack(pack(first)))).people)).toBe(JSON.stringify(first.people))
  })

  it('lets you call them, and lets a widowed child marry again', () => {
    const life = old(kid({ mate: 'Olivia Smith' }))
    const law = joinInLaw(life, life.people[0], 'she')
    const was = law.rel
    expect(perform(life, { t: 'with', id: 'call', who: law.id })).toBeNull()
    expect(law.rel).toBeGreaterThan(was)
    law.age = 105
    for (let i = 0; i < 12 && law.alive && !life.dead; i++) {
      while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
      Object.assign(life.stats, { health: 95 })
      perform(life, { t: 'age' })
    }
    expect(law.alive).toBe(false)
    expect(life.people[0].mate === 'Olivia Smith').toBe(false)
    expect(life.log.some(e => e.text.includes('daughter-in-law'))).toBe(true)
  })

  it('shows money that adds up, and never for a child under 18', () => {
    const w = worthOf(kid())
    expect(w.net).toBe(w.saved - w.debt)
    expect(w.saved).toBeGreaterThan(0)
    expect(w.debt).toBeLessThan(20000)
    expect(worthOf(kid({ age: 45 })).debt).toBe(0)
    expect(worthOf(kid({ age: 45 })).saved).toBeGreaterThan(w.saved)
    expect(knowsWorth(kid({ age: 12 }))).toBe(false)
    expect(knowsWorth(kid({ role: 'mother' }))).toBe(false)
  })

  it('keeps a spouse, their job and their savings when you play on as your child', () => {
    let seen = 0
    for (let i = 0; i < 40 && seen < 4; i++) {
      const life = playLife(PATHS[i % PATHS.length], 'saver', 5200 + i, { wealth: WEALTHS[i % 5], drive: 'steady', family: true })
      const p = life.people.find(x => x.alive && x.role === 'child' && inLawOf(life, x) && x.work)
      if (!p) continue
      seen++
      const law = inLawOf(life, p)!
      expect(law.name).toBe(p.mate)
      expect(law.pronoun).not.toBe(p.pronoun)
      const next = newLife(heirSetup(life, p.id), 9)
      const mate = spouseOf(next)!
      expect([mate.name, mate.age, mate.pronoun, mate.work]).toEqual([law.name, law.age, law.pronoun, law.work])
      expect(mateOf(next)).toBe(mate)
      const m = next.money
      const share = next.setup.from!.share
      expect(Math.abs(m.cash + m.k401 + m.brokerage - share - Math.round(p.kid?.fund ?? 0) - worthOf(p).saved - worthOf(law).saved)).toBeLessThan(2500)
      const grand = life.people.filter(x => x.alive && x.role === 'grandchild' && x.of === p.id)
      expect(next.people.filter(x => x.role === 'child').map(x => x.name).sort()).toEqual(grand.map(x => x.name).sort())
    }
    expect(seen).toBe(4)
  })
})
