import { describe, expect, it } from 'vitest'
import { newLife, step, type Action, type Life } from '../src/engine'
import { NAMES, careerById } from '../src/engine/data'
import { firmOf, openCost, rateOf, takeOf } from '../src/engine/firms'
import { newFirm, sync } from '../src/engine/systems/firm'
import { helpersFor, rivalFor } from '../src/engine/world'
import { babySetup, nextAction } from './helpers'

let base: Life | null = null
function owner(careerId = 'cpa_firm', places = 6): Life {
  if (!base) { base = newLife(babySetup(), 21); while (base.age < 35) base = step(base, nextAction(base)).state }
  const life = structuredClone(base)
  life.pending = []
  life.career.history = []
  life.contacts = []
  for (const p of life.people) p.rel = 20
  const def = careerById(careerId)
  const f = newFirm(def, 'Test Business', def.levels[0].pay[1])
  Object.assign(f, { places, most: places, years: 6, rep: 60, brand: 30, boss: 'office' })
  life.career.job = { careerId, level: 0, title: '', employer: f.name, pool: 'self', pay: takeOf(f), yearsAtLevel: 0, years: 6, startAge: life.age - 6, boss: '', stressShift: 0, specialty: null, firm: f }
  life.career.perf = 65
  sync(life)
  return life
}
const go = (life: Life, a: Action) => { const r = step(life, a); expect(r.error ?? null, JSON.stringify(a)).toBeNull(); return r.state }
const years = (life: Life, n: number) => { const end = life.age + n; for (let i = 0; i < 300 && life.age < end && !life.dead; i++) life = step(life, nextAction(life)).state; return life }
const banker = { id: 'conx', name: 'Dana Ruiz', pronoun: 'she' as const, age: 44, rel: 70, trait: 'loyal', skill: 70, happy: 60, careerId: 'corporate_finance', level: 1, title: 'Senior analyst', at: 'Ford', pay: 120000, how: 'peer' as const, met: { at: 'Nike', age: 30 } }

describe('One world', () => {
  it('lets somebody you know help, and says who and why', () => {
    const life = owner()
    expect(helpersFor(life, firmOf(life)!)).toEqual([])
    const [cost, rate] = [openCost(firmOf(life)!, 1), rateOf(firmOf(life)!)]
    life.contacts.push(banker)
    life.career.history.push({ title: 'Agent', employer: 'Compass', careerId: 'real_estate', from: 22, to: 28, lastPay: 60000, why: '' })
    sync(life)
    const f = firmOf(life)!
    const list = helpersFor(life, f)
    expect(list.find(h => h.id === 'banker')!.line).toMatch(/^Dana, from Nike, /)
    expect(list.find(h => h.id === 'realtor')!.you).toBe(true)
    for (const h of list) expect(h.line).not.toMatch(/[{}]|undefined/)
    expect(rateOf(f)).toBeCloseTo(rate - 0.005)
    expect(openCost(f, 1)).toBeLessThan(cost)
  })
  it('keeps one competitor for good, and takes it from this life first', () => {
    const life = owner()
    const f = firmOf(life)!
    const name = rivalFor(life, f, 'office')
    expect(NAMES.employers.local_accounting).toContain(name)
    life.sold = [{ name: 'Old Office', careerId: 'cpa_firm', places: 3, to: '', turn: life.turn, price: 1 }]
    expect(rivalFor(life, f, 'office')).toBe('Old Office')
    f.rival = name
    expect(rivalFor(life, f, 'office')).toBe(name)
    expect(rivalFor(life, firmOf(owner('gym'))!, 'gym')).toBe('the other gym across town')
  })
  it('keeps the people you let go in your life', () => {
    let life = owner('gym', 4)
    life = years(life, 3)
    const f = firmOf(life)
    const m = f?.crew?.find(x => !x.kin && !x.share && x.years >= 2)
    if (!m) return
    life.pending = []
    life = go(life, { t: 'staffer', act: 'letgo', who: m.id })
    expect(life.contacts.some(c => c.name === m.name && c.met.at === f!.name)).toBe(true)
  })
  it('keeps a business you sold going', () => {
    let life = owner()
    life.sold = [{ name: 'Old Office', careerId: 'cpa_firm', places: 10, to: '', turn: life.turn, price: 1 }]
    life = years(life, 18)
    if (!life.dead) expect(life.log.some(l => l.text.includes('Old Office'))).toBe(true)
    expect(life.sold!.find(s => s.name === 'Old Office')!.places).toBeGreaterThan(0)
  })
})
