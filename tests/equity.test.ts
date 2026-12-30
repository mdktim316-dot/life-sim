import { describe, expect, it } from 'vitest'
import { newLife, step, type Action, type Life } from '../src/engine'
import { EQUITY, NAMES, careerById } from '../src/engine/data'
import { fundStanding, nextSize, record, stakeInFund } from '../src/engine/equity'
import { firmOf, mineOf, takeOf } from '../src/engine/firms'
import { newFirm } from '../src/engine/systems/firm'
import { netWorth } from '../src/engine/util'
import { babySetup, nextAction } from './helpers'

const year = (life: Life) => { const age = life.age; for (let i = 0; i < 40 && life.age === age && !life.dead; i++) life = step(life, nextAction(life)).state; return life }
let base: Life | null = null
const grown = (seed = 1) => { if (!base) { base = newLife(babySetup(), 11); while (base.age < 30) base = year(base) } const l = structuredClone(base); l.seed += seed; l.pending = []; return l }
const go = (life: Life, a: Action) => { const r = step(life, a); expect(r.error ?? null, JSON.stringify(a)).toBeNull(); return r.state }
const worker = (level = 0, seed = 1) => {
  const life = grown(seed)
  const lv = careerById('private_equity').levels[level]
  life.career.job = { careerId: 'private_equity', level, title: lv.title, employer: 'KKR', pool: 'private_equity', pay: lv.pay[1], yearsAtLevel: 0, years: 0, startAge: life.age, boss: 'Test Boss', stressShift: 0, specialty: null }
  life.career.perf = 80
  return life
}
const starter = (seed = 1) => {
  const life = grown(seed)
  life.sold = [{ name: 'Test Coffee', careerId: 'coffee_shop', places: 30, to: '', turn: life.turn, price: 20000000 }]
  life.money.cash = 6000000
  life.stats.reputation = 80
  return go(life, { t: 'startFund' })
}
const seller = (seed = 1, places = 40) => {
  const life = grown(seed)
  const def = careerById('coffee_shop')
  const f = newFirm(def, 'Test Coffee', def.levels[0].pay[1])
  Object.assign(f, { places, most: places, years: 12, rep: 70, brand: 45, boss: 'office' })
  life.career.job = { careerId: 'coffee_shop', level: 0, title: '', employer: f.name, pool: 'self', pay: takeOf(f), yearsAtLevel: 0, years: 12, startAge: life.age - 12, boss: '', stressShift: 0, specialty: null, firm: f }
  life.career.perf = 72
  return go(life, { t: 'firmBids' })
}

describe('Working in private equity', () => {
  it('gives you companies to study, buy, change and sell, and the gain pays you', () => {
    let life = year(worker(1))
    expect(life.fund!.at).toBe('KKR')
    const d = life.fund!.offers![0]
    if (!d.known) life = go(life, { t: 'deal', act: 'study', id: d.id })
    life = go(life, { t: 'deal', act: 'buy', id: d.id })
    expect(step(life, { t: 'deal', act: 'buy', id: life.fund!.offers![0].id }).error).toBeTruthy()
    expect(step(life, { t: 'deal', act: 'sell', id: d.id }).error).toBeTruthy()
    life = go(life, { t: 'deal', act: 'plan', id: d.id, value: 'fix' })
    for (let i = 0; i < 9 && life.fund?.deals.some(x => x.id === d.id); i++) life = year(life)
    if (life.fund) expect(life.fund.done.some(x => x.name === d.name)).toBe(true)
  })
  it('leaves the deals behind when you leave', () => {
    let life = year(worker())
    life.career.job = null
    life = year(life)
    expect(life.fund).toBeUndefined()
  })
  it('makes money on most deals and loses on some', () => {
    const all: number[] = []
    for (let seed = 1; seed < 14; seed++) {
      let life = starter(seed)
      for (let y = 0; y < 14 && life.fund && !life.dead; y++) {
        for (const d of life.fund.offers ?? []) if (life.fund && (life.fund.own || life.fund.bought !== life.turn) && d.equity <= life.fund.left && life.fund.deals.length < 5) life = go(life, { t: 'deal', act: 'buy', id: d.id })
        life = year(life)
      }
      if (life.fund) all.push(...life.fund.done.map(d => d.got / d.paid))
    }
    const mean = all.reduce((a, b) => a + b, 0) / all.length
    expect(all.length).toBeGreaterThan(30)
    expect(mean).toBeGreaterThan(1.3)
    expect(mean).toBeLessThan(2.6)
    expect(all.filter(x => x < 1).length / all.length).toBeGreaterThan(0.05)
    expect(all.filter(x => x < 1).length / all.length).toBeLessThan(0.45)
  }, 60000)
})
describe('A firm of your own', () => {
  it('has to be earned', () => {
    const life = grown()
    life.sold = []
    life.money.cash = 9e6
    life.stats.reputation = 90
    expect(fundStanding(life).status).not.toBe('ready')
    expect(step(life, { t: 'startFund' }).error).toBeTruthy()
  })
  it('puts your money next to theirs, pays a fee, and cannot fire you', () => {
    let life = starter()
    expect(life.career.job!.own).toBe(true)
    expect(stakeInFund(life)).toBeGreaterThan(0)
    const worth = netWorth(life)
    expect(worth).toBeGreaterThan(5000000)
    life.career.perf = 5
    for (let i = 0; i < 6 && !life.dead; i++) { life = year(life); expect(life.career.job?.own || life.dead || life.career.retired).toBeTruthy() }
  })
  it('stays open when you sell a business next to it', () => {
    let life = seller()
    life.stats.reputation = 80
    life.sold = [{ name: 'Old', careerId: 'gym', places: 9, to: '', turn: 0, price: 2e7 }]
    life.money.cash = 5e6
    life = go(life, { t: 'startFund' })
    const id = life.firms[0].job.firm!.id
    life = go(life, { t: 'firmSell', id: life.firms[0].job.firm!.bids!.list.find(b => (b.part ?? 1) === 1)!.id, firm: id })
    expect(life.fund?.own).toBe(true)
    expect(life.sold!.at(-1)!.name).toBe('Test Coffee')
    expect(life.contacts.some(c => c.now && c.how === 'boss')).toBe(false)
  })
  it('makes the next fund harder after bad deals', () => {
    const life = starter()
    const d = { name: 'A', careerId: 'coffee_shop', paid: 5e6, years: 4, age: 40 }
    expect(nextSize({ ...life.fund!, done: [{ ...d, got: 12e6 }] })).toBeGreaterThan(life.fund!.size)
    expect(nextSize({ ...life.fund!, done: [{ ...d, got: 3e6 }] })).toBe(0)
    expect(record({ ...life.fund!, done: [{ ...d, got: 10e6 }] })).toBe(2)
  })
})
describe('Selling to private equity', () => {
  it('brings several real firms with different offers', () => {
    const life = seller()
    const bids = firmOf(life)!.bids!.list.filter(b => b.id.startsWith('equity'))
    expect(bids.length).toBe(EQUITY.sale.firms)
    for (const b of bids) expect(NAMES.employers.private_equity).toContain(b.by)
  })
  it('leaves you a stake, a number to hit, and a second payday or the door', () => {
    const ends = { go: 0, stay: 0, out: 0 }
    for (let seed = 1; seed < 9; seed++) {
      let life = seller(seed)
      const bid = firmOf(life)!.bids!.list.find(b => b.id.startsWith('equity'))!
      const cash = life.money.cash
      life = go(life, { t: 'firmSell', id: bid.id })
      const f = firmOf(life)!
      expect(f.pe!.by).toBe(bid.by)
      expect(mineOf(f)).toBeCloseTo(1 - bid.part!)
      expect(life.money.cash).toBeGreaterThan(cash)
      for (let i = 0; i < 12 && !life.dead; i++) {
        while (life.pending.length && life.pending[0].kind !== 'peExit') life = step(life, nextAction(life)).state
        const card = life.pending[0]
        if (card) {
          expect(card.text).not.toMatch(/[{}]|undefined|NaN/)
          const stay: boolean = seed % 4 === 0 && !ends.stay
          life = go(life, { t: 'choose', option: stay ? 'stay' : 'go' })
          ends[stay ? 'stay' : 'go']++
          if (!stay) break
        }
        // Even seeds grow it, the others let it sit
        if (seed % 2 === 0 && firmOf(life)?.pe) life = step(life, { t: 'grow', n: 2, pay: 'cash' }).state
        const had = !!firmOf(life)?.pe
        life = year(life)
        if (had && !firmOf(life) && life.sold?.some(s => s.share)) { ends.out++; for (let k = 0; k < 4; k++) life = year(life); if (!life.dead) expect(life.sold!.some(s => s.share)).toBe(false); break }
      }
    }
    expect(ends.go + ends.stay, JSON.stringify(ends)).toBeGreaterThan(1)
  }, 60000)
})
