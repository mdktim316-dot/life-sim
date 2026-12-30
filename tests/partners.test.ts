import { describe, expect, it } from 'vitest'
import { newLife, step, type Action, type Life } from '../src/engine'
import { netOf } from '../src/engine/books'
import { BUSINESSES, PARTNERS, careerById } from '../src/engine/data'
import { firmOf, mineOf, takeOf } from '../src/engine/firms'
import { changesOf, madeOf, matePrice, mates, outPrice, yearNow } from '../src/engine/partners'
import { nowAfter } from '../src/engine/preview'
import { newFirm, sync } from '../src/engine/systems/firm'
import { babySetup, nextAction } from './helpers'

const year = (life: Life) => { const age = life.age; for (let i = 0; i < 40 && life.age === age && !life.dead; i++) life = step(life, nextAction(life)).state; return life }
let base: Life | null = null
const grown = () => { if (!base) { base = newLife(babySetup(), 11); while (base.age < 28) base = year(base) } return structuredClone(base) }
const owner = (careerId = 'coffee_shop', places = 6) => {
  const life = grown()
  const def = careerById(careerId)
  const f = newFirm(def, 'Test Company', def.levels[0].pay[1])
  Object.assign(f, { places, most: places, years: 9, rep: 66, boss: places > 3 ? 'manager' : 'you' })
  life.career.job = { careerId, level: 0, title: def.levels[0].title, employer: f.name, pool: 'self', pay: takeOf(f), yearsAtLevel: 0, years: 9, startAge: life.age - 9, boss: '', stressShift: 0, specialty: null, firm: f } as unknown as Life['career']['job']
  life.money.cash = 900000
  life.pending = []
  return life
}
const go = (life: Life, a: Action) => { const r = step(life, a); expect(r.error ?? null, JSON.stringify(a)).toBeNull(); return r.state }
const total = (life: Life) => { const f = firmOf(life)!; return mineOf(f) + (f.owners ?? []).reduce((n, o) => n + o.share, 0) }
const withMate = (out: 'fair' | 'slow' | 'shake' = 'fair') => {
  const life = owner()
  const m = mates(life, firmOf(life)!).find(x => x.from === 'investor')!
  return { life: go(life, { t: 'partnerIn', who: m.id, share: 0.1, runs: 'you', out }), m, was: life }
}

describe('Partners', () => {
  it('put their money into the business and get their part of the year', () => {
    const { life, was } = withMate()
    const f = firmOf(life)!
    expect(mineOf(f)).toBeCloseTo(0.9)
    expect(total(life)).toBeCloseTo(1)
    expect(f.fund - firmOf(was)!.fund).toBe(matePrice(was, firmOf(was)!, 0.1))
    expect(life.money.cash).toBe(was.money.cash)
    expect(takeOf(f)).toBeLessThan(takeOf(firmOf(was)!))
  })
  it('cost what you agreed when one of you wants out', () => {
    const price = (['fair', 'slow', 'shake'] as const).map(t => { const { life } = withMate(t); const f = firmOf(life)!; return outPrice(life, f, f.owners![0]) })
    expect(price[1].price).toBeGreaterThan(price[0].price)
    expect(price[2].price).toBeGreaterThan(price[1].price)
    expect(price[1].down).toBeLessThan(price[1].price / 3)
    const { life } = withMate('slow')
    const back = go(life, { t: 'partnerOut', who: firmOf(life)!.owners![0].id })
    expect(firmOf(back)!.mine).toBeUndefined()
    expect(firmOf(back)!.owners).toBeUndefined()
    expect(back.money.loans.some(l => l.firm === firmOf(back)!.id)).toBe(true)
  })
  it('only ask for something once in a while, and every answer works', () => {
    let cards = 0, years = 0
    for (const out of ['fair', 'shake'] as const) for (const pick of [0, 1]) {
      let { life } = withMate(out)
      firmOf(life)!.owners![0].want = 'grow'
      for (let i = 0; i < 25 && !life.dead && firmOf(life); i++) {
        years++
        const card = life.pending[0]
        if (card?.kind === 'owner') {
          cards++
          expect(card.text).not.toMatch(/\{|undefined/)
          const opts = card.options.filter(o => !o.disabled)
          life = go(life, { t: 'choose', option: opts[Math.min(pick, opts.length - 1)].id })
          if (firmOf(life)) expect(total(life)).toBeCloseTo(1, 2)
        }
        life = year(life)
      }
    }
    expect(cards / years).toBeLessThan(0.25)
  })
})
describe('Your own money', () => {
  it('fixes it up, spreads the word, pays the loan or waits inside', () => {
    const life = owner()
    sync(life)
    const was = firmOf(life)!
    const fix = go(life, { t: 'putIn', how: 'fix', amount: 60000 })
    expect(takeOf(firmOf(fix)!)).toBeGreaterThan(takeOf(was))
    expect(fix.money.cash).toBe(840000)
    expect(firmOf(fix)!.put!.total).toBe(60000)
    expect(step(fix, { t: 'putIn', how: 'fix', amount: 60000 }).error).toBeTruthy()
    const back = (takeOf(firmOf(fix)!) - takeOf(was)) / 60000
    expect(back).toBeGreaterThan(0.05)
    expect(back).toBeLessThan(0.25)
    expect(firmOf(go(life, { t: 'putIn', how: 'name', amount: 20000 }))!.rep).toBeGreaterThan(was.rep)
    expect(firmOf(go(life, { t: 'putIn', how: 'save', amount: 5000 }))!.fund).toBe(was.fund + 5000)
    expect(step(life, { t: 'putIn', how: 'loan', amount: 5000 }).error).toBeTruthy()
  })
  it('gets matched by a happy partner, and grows your part next to an unhappy one', () => {
    const { life } = withMate()
    const happy = go(life, { t: 'putIn', how: 'fix', amount: 50000 })
    expect(life.money.cash - happy.money.cash).toBe(45000)
    expect(mineOf(firmOf(happy)!)).toBeCloseTo(0.9)
    firmOf(life)!.owners![0].mood = 20
    const cold = go(life, { t: 'putIn', how: 'fix', amount: 50000 })
    expect(life.money.cash - cold.money.cash).toBe(50000)
    expect(mineOf(firmOf(cold)!)).toBeGreaterThan(0.9)
    expect(total(cold)).toBeCloseTo(1, 2)
  })
  it('keeps books that add up through all of it', () => {
    let { life } = withMate()
    life = go(life, { t: 'putIn', how: 'fix', amount: 50000 })
    life = go(life, { t: 'putIn', how: 'name', amount: 9000 })
    life = year(life)
    const b = firmOf(life)?.books?.at(-1)
    if (!b) return
    expect(b.putIn).toBeGreaterThanOrEqual(45000)
    expect(Number.isFinite(netOf(b))).toBe(true)
  })
})
describe('Now next to after', () => {
  it('says exactly what the decision then does, for every kind of business', () => {
    for (const def of BUSINESSES) {
      const life = owner(def.id, 5)
      const id = firmOf(life)!.id
      for (const a of [{ t: 'firmStaff', value: 'lean', firm: id }, { t: 'firmBoss', value: 'you', firm: id }, { t: 'putIn', how: 'name', amount: 4000, firm: id }, { t: 'grow', n: 1, pay: 'cash', firm: id }] as Action[]) {
        const { now, after } = nowAfter(life, id, a)
        const r = step(life, a)
        expect(!!after, `${def.id} ${a.t}`).toBe(!r.error)
        expect(now).toEqual(yearNow(life))
        if (!r.error) expect(after).toEqual(yearNow(r.state))
      }
    }
  })
  it('explains a year with reasons that add up', () => {
    let life = owner()
    for (let i = 0; i < 5 && firmOf(life); i++) {
      life = year(life)
      const [a, b] = (firmOf(life)?.books ?? []).slice(-2)
      if (!b) continue
      const sum = changesOf(a, b).reduce((n, c) => n + c.amount, 0)
      expect(Math.abs(sum - (madeOf(b.parts!) - madeOf(a.parts!)))).toBeLessThan(1500)
      for (const c of changesOf(a, b)) expect(PARTNERS.why[c.id]).toBeTruthy()
    }
  })
  it('gives an owner the same card every year', () => {
    let life = owner()
    for (let i = 0; i < 4 && firmOf(life); i++) {
      const from = life.log.length
      life = year(life)
      if (firmOf(life)) expect(life.log.slice(from).filter(e => e.big?.id?.startsWith('biz_')).length).toBe(1)
    }
  })
})
