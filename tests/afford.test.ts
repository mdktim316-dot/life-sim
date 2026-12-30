import { describe, expect, it } from 'vitest'
import type { Life } from '../src/engine'
import { newLoan } from './helpers'
import { advice, afford } from '../src/engine/systems/afford'
import { budget } from '../src/engine/systems/budget'
import { firmFrom } from '../src/engine/firms'
import { worker } from './helpers'

const see = (life: Life) => { const b = budget(life); const a = afford(life, b); return { ...a, say: advice(life, a, b) } }
const retiree = (over: Partial<Life['money']> = {}, age = 66): Life => {
  const life = worker()
  Object.assign(life, { age, turn: age, lifestyle: 'comfortable' })
  life.career.job = null
  life.career.retired = true
  life.career.retiredAge = age - 1
  life.money.loans = []
  Object.assign(life.money, { cash: 0, brokerage: 0, basis: 0, k401: 0, roth: 0, card: 0, ...over })
  return life
}
describe('can you afford it', () => {
  it('leaves a retiree with five million in the bank alone', () => {
    const r = see(retiree({ cash: 5000000 }))
    expect(r.gap).toBeGreaterThan(20000)
    expect(r.level).toBe('calm')
    expect(r.say!.text).toContain('60+ years')
    expect(r.say!.fix).toBeUndefined()
  })
  it('is not fooled by an owner with a low salary and a lot in investments, and never counts the business as cash', () => {
    const life = worker({ pay: 30000 })
    life.age = 50
    life.money.brokerage = 4000000
    life.money.basis = 2000000
    life.lifestyle = 'lavish'
    life.career.job = { ...life.career.job!, careerId: 'coffee_shop', level: 0, firm: firmFrom('coffee_shop', 2, 'Test', 30000, 6), pay: 30000 }
    const r = see(life)
    expect(r.level).toBe('calm')
    expect(r.stocks).toBeLessThan(4000000)
    expect(r.stocks).toBeCloseTo(4000000 - 2000000 * 0.15, -2)
    expect(r.firm).toBeGreaterThan(0)
    expect(r.reach).toBeCloseTo(r.cash + r.stocks + r.retire, 0)
  })
  it('sees through a big house and an empty account', () => {
    const life = retiree({ cash: 4000 }, 70)
    life.homes = [{ id: 'h1', typeId: 'starter', value: 2000000, loanId: null, use: 'live', care: 'basic', city: life.city, condition: 80, core: 2000000, extra: 0, work: {} } as unknown as Life['homes'][number]]
    life.housing = 'own'
    const r = see(life)
    expect(r.home).toBe(2000000)
    expect(r.reach).toBeLessThan(5000)
    expect(r.level).toBe('soon')
    expect(r.say!.text).toContain('on paper')
    expect(r.say!.fix).toBeTruthy()
  })
  it('tells a new grad with loans the truth', () => {
    const life = worker({ pay: 36000 })
    life.lifestyle = 'comfortable'
    life.money.cash = 1500
    life.money.loans = [newLoan(90000)]
    const r = see(life)
    expect(r.level).toBe('soon')
    expect(r.say!.fix).toMatch(/\$/)
  })
  it('says nothing to a high earner who has saved nothing, because income covers it', () => {
    const life = worker({ pay: 300000 })
    life.money.cash = 0
    life.money.loans = []
    const r = see(life)
    expect(r.level).toBe('fine')
    expect(r.say).toBeNull()
  })
  it('counts retirement money only when it can be reached', () => {
    const young = see(retiree({ cash: 60000, k401: 900000 }, 52))
    const old = see(retiree({ cash: 60000, k401: 900000 }, 62))
    // Stopped early, it is there but it costs a penalty
    expect(young.retire).toBeLessThan(old.retire)
    const working = worker({ pay: 20000 })
    Object.assign(working.money, { cash: 5000, k401: 500000, loans: [] })
    working.lifestyle = 'lavish'
    const w = see(working)
    expect(w.retire).toBe(working.money.rothBasis)
    expect(w.later).toBeGreaterThan(200000)
  })
  it('lasts longer with more saved, and turns yellow in between', () => {
    const levels = [50000, 700000, 6000000].map(cash => see(retiree({ cash })))
    expect(levels.map(l => l.level)).toEqual(['soon', 'some', 'calm'])
    expect(levels[1].years!).toBeGreaterThan(levels[0].years!)
    expect(levels[1].say!.text).toContain(`until you are ${levels[1].age}`)
  })
})
