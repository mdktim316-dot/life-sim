import { describe, expect, it } from 'vitest'
import { step, type Life } from '../src/engine'
import { BUSINESSES, FORMS, careerById } from '../src/engine/data'
import { drewIn, incomeStatement, simpleYear } from '../src/engine/books'
import { allFirms, firmOf, payOut, takeOf } from '../src/engine/firms'
import { advise, changeCost, compare, cpaDeal, fundsCan } from '../src/engine/forms'
import { firmYear, sync } from '../src/engine/systems/firm'
import { Rng } from '../src/engine/rng'
import { nextAction, worker } from './helpers'

type Act = Parameters<typeof step>[1]
const go = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeUndefined(); return r.state }
const no = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeTruthy(); return r.error! }
const settle = (life: Life) => { while (life.pending.length) life = step(life, nextAction(life)).state; return life }
const friend = (over = {}) => ({ id: 'f9', role: 'friend', name: 'Dana Whitlock', pronoun: 'she', age: 41, rel: 82, alive: true, trait: 'kind', work: { careerId: 'public_tax', level: 3, pay: 160000 }, ...over }) as unknown as Life['people'][number]
const start = (extra: object = {}, id = 'cleaning', cash = 900000) => {
  const life = worker({ perf: 75 })
  Object.assign(life, { age: 40, turn: 40, credit: 780 })
  life.money.cash = cash
  life.career.expYears = 18
  const g = careerById(id).group
  life.career.exp[g] = 20; life.career.hard[g] = 15
  life.people.push(friend())
  return settle(go(life, { t: 'startCareer', careerId: id, ...extra } as Act))
}

describe('kinds of business on paper', () => {
  it('opens as any of the five, and a partnership needs somebody', () => {
    for (const f of FORMS.list) {
      const life = start(f.partner ? { form: f.id, partner: 'f9', share: 0.6 } : { form: f.id })
      const firm = firmOf(life)!
      expect(firm.form).toBe(f.id)
      expect(firm.owners?.[0]?.kind).toBe(f.partner)
      if (f.partner) expect(firm.mine).toBe(0.6)
    }
    const bare = worker()
    bare.money.cash = 900000
    expect(no(bare, { t: 'startCareer', careerId: 'cleaning', form: 'gp' })).toBeTruthy()
  })
  it('taxes each one its own way', () => {
    const f = { ...firmOf(start())!, base: 200000 }
    const [llc, s, c] = [payOut({ ...f, form: 'llc' }), payOut({ ...f, form: 's' }), payOut({ ...f, form: 'c' })]
    expect([llc.dist, llc.div, llc.corp]).toEqual([0, 0, 0])
    expect(s.salary).toBeLessThan(llc.salary)
    expect(s.dist).toBeGreaterThan(0)
    expect(c.corp).toBe(Math.round((takeOf({ ...f, form: 'c' }) - c.salary) * 0.21))
    expect(c.div).toBeGreaterThan(0)
    // Nothing gets lost on the way
    for (const [form, p] of [['llc', llc], ['s', s], ['c', c]] as const) expect(p.salary + p.dist + p.div + p.stay + p.tax).toBe(takeOf({ ...f, form }))
  })
  it('makes an S-corp worth it only once there is enough profit', () => {
    const life = start()
    const at = (base: number) => { const l = structuredClone(life); firmOf(l)!.base = base; firmOf(l)!.first = base; sync(l); const all = compare(l, firmOf(l)!); return (id: string) => all.find(x => x.pick.form === id && !x.pick.asS)!.keep }
    const [small, big] = [at(35000), at(260000)]
    expect(small('s')).toBeLessThan(small('llc'))
    expect(big('s')).toBeGreaterThan(big('llc'))
    expect(big('c')).toBeLessThan(big('s'))
  })
  it('protects your savings, unless it is a partnership', () => {
    const hit = (form: 'gp' | 'llc', holding = false) => {
      for (let s = 0; s < 900; s++) {
        const life = start(form === 'gp' ? { form, partner: 'f9', share: 0.5 } : { form })
        life.seed = s
        const f = firmOf(life)!
        Object.assign(f, { years: 4, cover: 'none', places: 1, rep: 60 })
        if (holding) life.holding = { name: 'H', since: 40, cash: 1000, open: { age: 40, was: 1000, cash: 0, moved: 0, putIn: 0, out: 0, fee: 0 }, books: [] }
        life.money.cash = 1000000
        const n = life.log.length
        firmYear(life, new Rng(5), 0)
        if (life.log.slice(n).some(e => /claim came to/.test(e.text))) return 1000000 - life.money.cash
      }
      throw new Error('Nobody was ever sued')
    }
    expect(hit('llc')).toBe(0)
    expect(hit('gp')).toBeGreaterThan(1000)
    expect(hit('gp', true)).toBe(0)
  })
  it('changes later, for a price, and leaving a C-corp is taxed', () => {
    const life = start({ form: 'c' })
    firmOf(life)!.years = 6
    life.turn += 1
    const cost = changeCost(life, firmOf(life)!, { form: 'llc' })
    expect(cost.tax).toBeGreaterThan(0)
    const next = go(life, { t: 'firmForm', form: 'llc' })
    expect(life.money.cash - next.money.cash).toBe(cost.fee + cost.tax)
    expect(no(next, { t: 'firmForm', form: 'c' })).toMatch(/paperwork|One change/i)
    next.turn++
    expect(changeCost(next, firmOf(next)!, { form: 'llc', asS: true }).tax).toBe(0)
    const s = go(next, { t: 'firmForm', form: 'llc', asS: true })
    expect(fundsCan(firmOf(s)!)).toBe(false)
    s.turn++
    const back = go(s, { t: 'firmForm', form: 'llc' })
    back.turn++
    expect(no(back, { t: 'firmForm', form: 's' })).toBeTruthy()
    const gp = go(back, { t: 'firmForm', form: 'gp', partner: 'f9', share: 0.9 })
    expect(firmOf(gp)!.owners![0].id).toBe('f9')
  })
  it('has a CPA who costs money, less if you know one, nothing if you are one', () => {
    const life = start()
    expect(cpaDeal(life).who!.id).toBe('f9')
    const next = go(life, { t: 'hireCpa' })
    expect(life.money.cash - next.money.cash).toBe(Math.round(FORMS.cpa.fee * FORMS.cpa.friend))
    expect(firmOf(next)!.advice).toBe(next.turn)
    life.career.licenses.push('cpa')
    expect(cpaDeal(life).fee).toBe(0)
    const a = advise(life, firmOf(life)!)
    expect(a.why.length).toBeGreaterThan(30)
    expect(a.best.row.protect).toBe(1)
  })
  it('keeps the books to the dollar whatever the kind', () => {
    for (const form of ['llc', 's', 'c', 'gp', 'lp'] as const) for (const keep of ['home', 'most'] as const) {
      let life = start(form === 'gp' || form === 'lp' ? { form, partner: 'f9', share: 0.6 } : { form }, 'used_lot')
      life = go(life, { t: 'firmKeep', value: keep })
      for (let y = 0; y < 4 && firmOf(life); y++) life = settle(go(life, { t: 'age' }))
      if (!firmOf(life)) continue
      for (const b of firmOf(life)!.books!) {
        expect(incomeStatement(b).at(-1)!.amount, form).toBe(b.sales - b.goods - b.wages - b.other - b.boss - b.habits - b.bill - b.wear - b.lost - b.interest - b.tax)
        const lines = simpleYear(life, firmOf(life)!, b)
        const at = lines.findIndex(l => l.id === 'profit')
        expect(Math.abs(lines.slice(at, -1).reduce((n, l) => n + l.amount, 0) - lines.at(-1)!.amount), form).toBeLessThan(3)
        expect(Number.isFinite(drewIn(b))).toBe(true)
      }
    }
  })
  it('covers every kind of business', () => {
    for (const d of BUSINESSES) expect(FORMS.risks.some(r => r.kinds.includes(d.id))).toBe(true)
    expect(allFirms(start()).length).toBe(1)
  })
})
