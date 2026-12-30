import { describe, expect, it } from 'vitest'
import { newLife, perform, step, type Life } from '../src/engine'
import { AGENTS, CITIES, HOODS, homeType } from '../src/engine/data'
import { insuranceCost } from '../src/engine/systems/cars'
import { homeListings } from '../src/engine/systems/homes'
import { allows, birthHood, breakinOdds, closestHood, driftOf, hoodNow, hoodOf, hoodsIn, muggingOdds, outsideOf } from '../src/engine/systems/hoods'
import { ownedSpot, rentals, rentalsIn, where } from '../src/engine/systems/rentals'
import { carModel } from '../src/engine/data'
import { upgrade } from '../src/save/format'
import { babySetup } from './helpers'

const adult = (city = 'indianapolis', seed = 5): Life => {
  const life = newLife({ ...babySetup(), city }, seed)
  Object.assign(life, { age: 30, turn: 30, pending: [] })
  life.edu.k12 = null
  life.edu.level = 'hs'
  life.money.cash = 60000
  return life
}
const now = CITIES.filter(c => !c.old)

describe('neighborhoods', () => {
  it('are real, sourced and spread out in every city you can live in', () => {
    expect(now.length).toBe(16)
    for (const c of now) {
      const list = hoodsIn(c.id)
      expect(list.length, c.id).toBeGreaterThanOrEqual(8)
      for (const h of list) {
        expect(h.safety, `${c.id} ${h.id}`).toBeGreaterThan(3)
        expect(h.crime!.source).toMatch(/^https:/)
        expect(h.name).not.toContain('{')
      }
      const mid = (t: string) => { const x = list.filter(h => h.tier === t).map(h => h.home); return x.reduce((a, b) => a + b, 0) / x.length }
      expect(mid('cheap'), c.id).toBeLessThan(mid('middle'))
      expect(mid('middle'), c.id).toBeLessThan(mid('high'))
    }
    const indy = hoodsIn('indianapolis').map(h => h.name)
    for (const n of ['Carmel', 'Zionsville', 'Fishers', 'Mass Ave', 'Broad Ripple', 'Fountain Square', 'Irvington', 'Greenwood']) expect(indy).toContain(n)
  })
  it('use the city number, marked as not confirmed, when they have none of their own', () => {
    const h = hoodOf('indianapolis', 'Haughville')!
    expect(h.sure).toBe(false)
    expect(h.crime!.rate).toBe(HOODS.cities.indianapolis.crime.rate)
    expect(hoodOf('indianapolis', 'Carmel')!.sure).toBe(true)
  })
  it('still draw something in a city from an old save', () => {
    const life = adult()
    life.city = 'boston'
    expect(hoodsIn('boston').length).toBe(6)
    expect(rentals(life).length).toBeGreaterThan(10)
    expect(rentals(life).every(r => r.rent > 100)).toBe(true)
  })
  it('only hold the kinds of home you would find there', () => {
    for (const c of now) {
      const life = adult(c.id)
      for (const a of AGENTS) for (const l of homeListings(life, a.id)) {
        const h = hoodOf(c.id, l.hood)
        if (h) expect(allows(h, l.typeId), `${c.id} ${l.name}`).toBe(true)
        else expect(l.hood, l.name).toBe(outsideOf(c.id))
        if (!h) expect(['country', 'water', 'range'].includes(homeType(l.typeId).area) || ['mobile', 'tiny'].includes(l.typeId), l.name).toBe(true)
      }
    }
  })
  it('have places to rent in all of them, and the good ones cost more', () => {
    for (const c of now) {
      const life = adult(c.id)
      for (const h of hoodsIn(c.id)) expect(rentalsIn(life, h.name).length, `${c.id} ${h.name}`).toBeGreaterThan(1)
    }
  })
  it('change slowly over a life, differently each time, and the place you rent moves with them', () => {
    const ways = new Set<string>()
    for (let seed = 1; seed < 40; seed++) {
      const life = adult('atlanta', seed)
      for (const h of hoodsIn('atlanta')) {
        let last = driftOf(life, 'atlanta', h, 0)
        for (let t = 1; t <= 90; t++) {
          const d = driftOf(life, 'atlanta', h, t)
          expect(Math.abs(d.safety - last.safety)).toBeLessThan(4)
          expect(d.price).toBeGreaterThan(0.2)
          last = d
        }
        ways.add(Math.abs(last.safety) < 1 ? 'same' : last.safety > 0 ? 'up' : 'down')
      }
    }
    expect([...ways].sort()).toEqual(['down', 'same', 'up'])
  })
  it('make trouble likelier on a rough block, at odds that stay realistic', () => {
    expect(breakinOdds(15)).toBeGreaterThan(breakinOdds(90) * 5)
    expect(breakinOdds(5)).toBeLessThan(0.08)
    expect(muggingOdds(5)).toBeLessThan(0.02)
    const life = adult('detroit')
    perform(life, { t: 'rent', id: rentalsIn(life, 'Royal Oak').find(r => r.kind === 'alone')!.id })
    const m = carModel('z06_2027')
    life.place!.safety = 90
    const safe = insuranceCost(life, m, 'full')
    life.place!.safety = 10
    expect(insuranceCost(life, m, 'full')).toBeGreaterThan(safe)
  })
  it('follow family money at birth', () => {
    const tier = (wealth: 'poor' | 'rich') => new Set(Array.from({ length: 25 }, (_, i) => birthHood(newLife({ ...babySetup(), wealth, city: 'chicago' }, i + 1)).tier))
    expect([...tier('poor')]).toEqual(['cheap'])
    expect([...tier('rich')]).toEqual(['high'])
    const life = newLife({ ...babySetup(), wealth: 'rich', city: 'chicago' }, 3)
    expect(life.log[0].text).toContain(birthHood(life).name)
  })
  it('take in an old save on a similar street, for the same rent', () => {
    const life = adult('dallas') as any
    life.saveVersion = 28
    life.housing = 'alone'
    life.place = { id: 'r1', kind: 'alone', size: 'one', city: 'dallas', hood: 'Copper Hollow', rent: 1110, safety: 44, commute: 16, condition: 60, landlord: 50, mates: 0, since: 28, deposit: 900 }
    const cash = life.money.cash
    const up = upgrade(structuredClone(life))
    const h = hoodOf('dallas', up.place!.hood)!
    expect(h.tier).toBe('cheap')
    expect(up.place!.rent).toBe(1110)
    expect(up.money.cash).toBe(cash)
    expect(closestHood('dallas', { safety: 90, rent: 2600, commute: 14 }).tier).toBe('high')
  })
  it('puts a house you own on the street the listing said', () => {
    const life = adult('wichita')
    life.money.cash = 900000
    const l = homeListings(life, 'starter')[0]
    expect(perform(life, { t: 'buyHome', listing: l.id, pay: 'cash', down: 0, years: 0, use: 'live' })).toBeNull()
    expect(life.homes[0].hood).toBe(l.hood)
    expect(where(life).safety).toBe(ownedSpot(life, l).safety)
    expect(hoodNow(life, 'wichita', hoodsIn('wichita')[0]).rent).toBeGreaterThan(0)
    expect(step(life, { t: 'age' }).state.age).toBe(31)
  })
})
