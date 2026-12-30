import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { crewFx, findStaffer, fitFor, named, officePeople, payTable, peopleAt, peopleOn, placeRungs, teamOf, topRung } from '../src/engine/crew'
import { BUSINESSES, careerById } from '../src/engine/data'
import { firmOf, splitOf, takeOf } from '../src/engine/firms'
import { newFirm } from '../src/engine/systems/firm'
import { recruitStanding } from '../src/engine/systems/contacts'
import { worksAt } from '../src/engine/systems/past'
import { pack } from '../src/save/format'
import { babySetup, nextAction } from './helpers'

const autoStep = (life: Life) => { const age = life.age; for (let i = 0; i < 40 && life.age === age && !life.dead; i++) life = step(life, nextAction(life)).state; return life }
const worker = (seed = 11, years = 8) => {
  let life = newLife(babySetup(), seed)
  while (life.age < 22) life = autoStep(life)
  for (let i = 0; i < years; i++) life = autoStep(life)
  return life
}
const owner = (careerId: string, places: number, seed = 11) => {
  const life = structuredClone(worker(seed, 4))
  const def = careerById(careerId)
  const f = newFirm(def, 'Test Company', def.levels[0].pay[1])
  Object.assign(f, { places, most: places, years: 9, boss: places > 12 ? 'office' : places > 3 ? 'manager' : 'you' })
  life.career.job = { careerId, level: 0, title: def.levels[0].title, employer: f.name, pool: 'self', pay: 0, yearsAtLevel: 0, years: 9, startAge: life.age - 9, boss: '', stressShift: 0, specialty: null, firm: f }
  life.contacts = []
  life.pending = []
  return life
}
describe('People you work with', () => {
  it('come with a job, one of them the boss, and keep their own careers', () => {
    const life = worker()
    const now = life.contacts.filter(c => c.now)
    expect(now.length).toBeGreaterThanOrEqual(3)
    // Up to four above you, three beside you and somebody under you, and now and then one more
    expect(now.length).toBeLessThanOrEqual(10)
    expect(now.find(c => c.how === 'boss')?.name).toBe(life.career.job!.boss)
    expect(new Set(life.contacts.map(c => c.id)).size).toBe(life.contacts.length)
  })
  it('stay a short list for a whole life', () => {
    let life = worker(5, 0)
    for (let i = 0; i < 40 && !life.dead; i++) life = autoStep(life)
    expect(life.contacts.length).toBeLessThan(24)
    expect(JSON.stringify(life.contacts).length).toBeLessThan(12000)
  })
  it('are glad of a lunch, once a year', () => {
    let life = worker()
    life.pending = []
    const c = life.contacts[0]
    life = step(life, { t: 'contact', act: 'lunch', who: c.id }).state
    expect(life.contacts[0].rel).toBeGreaterThan(c.rel)
    expect(step(life, { t: 'contact', act: 'lunch', who: c.id }).error).toBeTruthy()
  })
  it('come to work with you when it makes sense, in a job that fits', () => {
    let life = owner('car_dealership', 2)
    const tax = { id: 'con1', name: 'Test Person', pronoun: 'she' as const, age: 34, rel: 80, trait: 'steady', skill: 80, happy: 50, careerId: 'public_tax', level: 2, title: 'Tax manager', at: 'Somewhere', pay: 120000, how: 'peer' as const, met: { at: 'Somewhere', age: 25 } }
    life.contacts = [tax]
    const f = firmOf(life)!
    expect(fitFor(f, tax).rung).toBe(null)
    expect(recruitStanding(life, { ...tax, rel: 10 }, f).status).toBe('no')
    const out = step(life, { t: 'recruit', who: 'con1', as: 'staff', firm: f.id })
    expect(out.error).toBeUndefined()
    life = out.state
    expect(life.contacts).toHaveLength(0)
    expect(firmOf(life)!.crew![0].name).toBe('Test Person')
    expect(findStaffer(life, firmOf(life)!, 'con1')!.pay).toBeGreaterThan(115000)
  })
})
describe('Your people', () => {
  it.each(BUSINESSES.map(b => b.id))('%s pays its staff what the books say', id => {
    for (const n of [1, 5, 40]) {
      const life = owner(id, n)
      const f = firmOf(life)!
      const table = payTable(f)
      expect(Math.abs(table.reduce((a, r) => a + r.n * r.pay, 0) - splitOf(f).wages)).toBeLessThan(splitOf(f).wages * 0.01 + 5)
      expect(table.reduce((a, r) => a + r.n, 0) + officePeople(life, f).length).toBe(teamOf(f))
      for (const r of table) expect(r.pay).toBeGreaterThan(5000)
      for (let i = 1; i < table.length; i++) expect(table[i].pay).toBeGreaterThan(table[i - 1].pay * 0.9)
    }
  })
  it('are the same people every time you look, and fast at 300 places', () => {
    const life = owner('car_dealership', 300)
    const f = firmOf(life)!
    const at = performance.now()
    const a = peopleOn(life, f, topRung(f))
    expect(performance.now() - at).toBeLessThan(400)
    expect(a).toEqual(peopleOn(life, f, topRung(f)))
    expect(a).toHaveLength(300)
    expect(pack(life).length).toBeLessThan(pack(owner('car_dealership', 1)).length + 2000)
  })
  it('can be raised, moved up and let go', () => {
    let life = owner('coffee_shop', 6)
    const f = firmOf(life)!
    const p = [0, 1, 2, 3, 4, 5].flatMap(i => peopleAt(life, f, i, 1)).find(m => m.perf >= 60 && m.years >= 1)!
    life = step(life, { t: 'staffer', act: 'promote', who: p.id, firm: f.id }).state
    const now = firmOf(life)!
    const m = now.crew!.find(x => x.name === p.name)!
    expect(m.seat.split('.')[1]).not.toBe('1')
    expect(m.steps).toHaveLength(1)
    const take = takeOf(now)
    life = step(life, { t: 'staffer', act: 'raise', who: m.id, firm: f.id }).state
    expect(takeOf(firmOf(life)!)).toBeLessThan(take)
    life = step(life, { t: 'staffer', act: 'letgo', who: m.id, firm: f.id }).state
    expect(findStaffer(life, firmOf(life)!, m.id)).toBeNull()
    const seat = peopleAt(life, firmOf(life)!, Number(m.seat.split('.')[0]), Number(m.seat.split('.')[1]))
    expect(seat.some(x => x.name === m.name)).toBe(false)
  })
  it('get cards about real people, and every answer works', () => {
    let seen = 0
    for (let seed = 1; seed < 9; seed++) {
      let life = owner('coffee_shop', 14, seed)
      for (let y = 0; y < 14 && !life.dead; y++) {
        const card = life.pending.find(p => p.kind === 'staff')
        if (card) {
          const f = firmOf(life)!
          expect(findStaffer(life, f, String(card.data!.who))).not.toBeNull()
          expect(card.text + card.title + card.options.map(o => o.label + o.detail).join()).not.toMatch(/[{}]|undefined|NaN/)
          for (const o of card.options.filter(x => !x.disabled)) {
            let only: Life = { ...structuredClone(life), pending: [structuredClone(card)] }
            const out = step(only, { t: 'choose', option: o.id })
            expect(out.error).toBeUndefined()
            only = out.state
            const seats = (firmOf(only)!.crew ?? []).map(m => m.seat)
            expect(new Set(seats).size).toBe(seats.length)
            expect(Math.abs(crewFx(firmOf(only)!)?.boost ?? 0)).toBeLessThan(0.07)
          }
          seen++
        }
        life = autoStep(life)
        if (!firmOf(life)) break
      }
    }
    expect(seen).toBeGreaterThan(8)
  })
  it('includes the kids who work there, on a rung that fits', () => {
    const life = owner('restaurant', 6)
    life.people.push({ id: 'k1', role: 'child', name: 'Test Kid', pronoun: 'she', age: 27, rel: 80, alive: true, trait: 'driven', work: { careerId: 'restaurant', level: 0, pay: 50000, title: 'Manager at Test Company' }, kid: { stats: { health: 70, smarts: 70, looks: 50, discipline: 70, athletic: 50 }, raise: 'balanced', firm: { since: 0, at: 'Test Company', before: null } } as never })
    const f = firmOf(life)!
    const m = named(life, f).find(x => x.kin === 'k1')!
    expect(findStaffer(life, f, m.id)!.name).toBe('Test Kid')
    expect(placeRungs(f, 0).length).toBe(6)
    const next = autoStep(life)
    const kid = next.people.find(p => p.id === 'k1')!
    if (kid.alive && kid.kid!.firm) expect(kid.work!.title).toMatch(/ at Test Company$/)
    void worksAt
  })
})
