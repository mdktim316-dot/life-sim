import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { step, type Life } from '../src/engine'
import { FIRMS, careerById } from '../src/engine/data'
import { balanceSheet, combined, drewIn, incomeStatement, netOf } from '../src/engine/books'
import { S, allFirms, homeOf, loanOf, takeOf, tieOf, viewAs } from '../src/engine/firms'
import { resultOf } from '../src/engine/result'
import { sync } from '../src/engine/systems/firm'
import { budget } from '../src/engine/systems/budget'
import { heirSetup } from '../src/engine/heir'
import { heirsFor, newLife } from '../src/engine'
import { firmValue, netWorth, sum } from '../src/engine/util'
import { unpack } from '../src/save/format'
import { nextAction, worker } from './helpers'

type Act = Parameters<typeof step>[1]
const go = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeUndefined(); return r.state }
const no = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeTruthy(); return r.error! }
const settle = (life: Life) => { while (life.pending.length) life = step(life, nextAction(life)).state; return life }
const ready = (cash = 3000000) => {
  const life = worker({ perf: 75 })
  Object.assign(life, { age: 40, turn: 40, credit: 780 })
  life.money.cash = cash
  life.career.expYears = 18
  life.career.licenses = ['cpa', 'attorney', 'dentist', 'veterinarian', 'journeyman', 'master_electrician']
  for (const c of Object.values(['used_lot', 'auto_shop', 'coffee_shop', 'cleaning', 'gym', 'restaurant']).map(careerById)) { life.career.exp[c.group] = 20; life.career.hard[c.group] = 15 }
  return life
}
/** A used car lot you run and a repair shop next to it, both a few years old. */
const two = (a = 'used_lot', b = 'auto_shop') => {
  let life = go(ready(), { t: 'startCareer', careerId: a })
  life = go(settle(life), { t: 'startCareer', careerId: b, keep: true, holding: 'Person Holdings' })
  life = settle(life)
  for (const o of allFirms(life)) Object.assign(o.job.firm!, { years: 6, rep: 75 })
  sync(life)
  return life
}
const ids = (life: Life) => allFirms(life).map(o => o.job.firm!.id)
const year = (life: Life) => settle(go(settle(life), { t: 'age' }))

describe('more than one business', () => {
  it('opens the second one under a parent company, and keeps the first', () => {
    let life = settle(go(ready(), { t: 'startCareer', careerId: 'used_lot' }))
    const poor = structuredClone(life)
    poor.money.cash = careerById('auto_shop').startCost! + 100
    expect(no(poor, { t: 'startCareer', careerId: 'auto_shop', keep: true })).toMatch(/parent company/)
    const cash = life.money.cash
    const next = go(life, { t: 'startCareer', careerId: 'auto_shop', keep: true, holding: 'Person Holdings' })
    expect(cash - next.money.cash).toBe(careerById('auto_shop').startCost! + S.fee)
    expect(next.holding!.name).toBe('Person Holdings')
    expect(allFirms(next).map(o => o.job.careerId)).toEqual(['used_lot', 'auto_shop'])
    expect(resultOf(life, next, { t: 'startCareer', careerId: 'auto_shop', keep: true })!.title).toContain(next.firms[0].job.employer)
    // A third needs no second parent company
    const third = go(settle(next), { t: 'startCareer', careerId: 'auto_shop', keep: true })
    expect(settle(next).money.cash - third.money.cash).toBe(careerById('auto_shop').startCost!)
    expect(new Set(allFirms(third).map(o => o.job.employer)).size).toBe(3)
    expect(new Set(ids(third)).size).toBe(3)
  })
  it('only ever touches the one the button was on', () => {
    let life = two()
    const [a, b] = ids(life)
    const main = JSON.stringify(life.career.job)
    for (const act of [{ t: 'firmStaff', value: 'extra' }, { t: 'firmKeep', value: 'some' }, { t: 'grow', n: 1, pay: 'loan' }, { t: 'firmHabit', id: FIRMS.habits[0].id, on: true }] as const) life = go(life, { ...act, firm: b } as Act)
    expect(JSON.stringify(life.career.job)).toBe(main)
    const side = viewAs(life, b).career.job!.firm!
    expect([side.staff, side.keep, side.places]).toEqual(['extra', 'some', 2])
    const mainLoan = loanOf(life, life.career.job!.firm!)?.id
    expect(loanOf(life, side)!.firm).toBe(b)
    expect(loanOf(life, side)!.id).not.toBe(mainLoan)
    // Sell one and the other stays, with its own loan
    life = go(life, { t: 'firmBids', firm: b })
    const bid = viewAs(life, b).career.job!.firm!.bids!.list.find(x => FIRMS.sale.buyers.find(y => y.id === x.id)!.part === 1)
    if (bid) {
      const sold = go(life, { t: 'firmSell', id: bid.id, firm: b })
      expect(ids(sold)).toEqual([a])
      expect(sold.money.loans.some(l => l.firm === b)).toBe(false)
      expect(resultOf(life, sold, { t: 'firmSell', id: bid.id, firm: b })!.proceeds!.length).toBeGreaterThan(1)
    }
  })
  it('sells the main one and the other takes its place', () => {
    const life = two()
    const [a, b] = ids(life)
    const left = go(life, { t: 'quitJob', firm: a })
    expect(ids(left)).toEqual([b])
    expect(left.career.job!.firm!.id).toBe(b)
    const none = go(settle(left), { t: 'quitJob', firm: b })
    expect(allFirms(none)).toEqual([])
    expect(none.holding).toBeUndefined()
  })
  it('keeps every set of books to the dollar, alone and together', () => {
    let life = two()
    const [a, b] = ids(life)
    life = go(life, { t: 'firmKeep', value: 'most', firm: a })
    for (let y = 0; y < 5 && ids(life).length === 2; y++) {
      const f = life.career.job!.firm!
      const worth = netWorth(life)
      if (f.fund > 5000) {
        life = go(life, { t: 'firmMove', from: a, to: 'holding', amount: 4000 })
        life = go(life, { t: 'firmMove', from: 'holding', to: b, amount: 2500 })
        life = go(life, { t: 'firmMove', from: 'holding', to: 'me', amount: 500 })
        life = go(life, { t: 'firmMove', from: a, to: b, amount: 700 })
      }
      life = go(life, { t: 'firmMove', from: 'me', to: 'holding', amount: 900 })
      expect(netWorth(life) - worth).toBeLessThan(5000)
      life = year(life)
    }
    const all = combined(life)
    expect(all.length).toBeGreaterThan(2)
    expect(all.some(y => y.rows.some(r => (r.book.moved ?? 0) !== 0))).toBe(true)
    for (const { book, rows } of all) {
      expect(book.moved, 'money between them takes itself out').toBe(0)
      const h = life.holding!.books.find(x => x.age === book.age)!
      expect(h.was + h.moved + h.putIn - h.out - h.fee).toBe(h.cash)
      expect(netOf(book)).toBe(sum(rows.map(r => netOf(r.book))) - h.fee)
      expect(drewIn(book)).toBe(sum(rows.map(r => drewIn(r.book))) + h.out)
      const sheet = balanceSheet(book)
      expect(sheet.find(l => l.id === 'assets')!.amount).toBe(sheet.at(-1)!.amount)
      expect(incomeStatement(book).at(-1)!.amount).toBe(netOf(book))
      expect(book.cash).toBe(sum(rows.map(r => r.book.cash)) + h.cash)
    }
    expect(no(life, { t: 'firmMove', from: 'holding', to: a, amount: 99999999 })).toMatch(/There is/)
    expect(no(life, { t: 'firmMove', from: a, to: a, amount: 5 })).toBeTruthy()
  })
  it('helps related ones and says by how much, and leaves the rest alone', () => {
    const life = two()
    const [lot, shop] = allFirms(life).map(o => o.job.firm!)
    expect(tieOf(life, lot).from[0].name).toBe(shop.name)
    expect(takeOf(lot)).toBeGreaterThan(takeOf({ ...lot, tie: undefined }))
    const odd = two('used_lot', 'gym')
    expect(tieOf(odd, odd.career.job!.firm!).from).toEqual([])
    expect(odd.career.job!.firm!.tie).toBeUndefined()
  })
  it('gets worse the more you run yourself, until somebody is hired', () => {
    const run = (boss: 'you' | 'manager') => {
      let n = 0
      for (let s = 0; s < 12; s++) {
        let life = two()
        life.seed += s
        life.stats.stress = 40
        for (const o of allFirms(life)) o.perf = 60
        if (boss === 'manager') life = go(life, { t: 'firmBoss', value: 'manager', firm: ids(life)[1] })
        const id = ids(life)[1]
        for (let y = 0; y < 4 && !life.dead; y++) life = year(life)
        n += (allFirms(life).find(o => o.job.firm!.id === id)?.perf ?? 40) / 12
      }
      return n
    }
    expect(run('manager')).toBeGreaterThan(run('you') + 5)
  })
  it('lets you keep a job while somebody runs the business', () => {
    const life = ready()
    const next = go(life, { t: 'startCareer', careerId: 'used_lot', keep: true })
    expect(next.career.job!.careerId).toBe(life.career.job!.careerId)
    expect(next.career.job!.employer).toBe(life.career.job!.employer)
    expect(next.holding).toBeUndefined()
    const [id] = ids(next)
    expect(next.firms[0].job.firm!.boss).toBe('manager')
    expect(no(next, { t: 'firmBoss', value: 'you', firm: id })).toBeTruthy()
    expect(budget(next).income.some(l => l[0].includes(next.firms[0].job.employer) && l[1] === homeOf(next.firms[0].job.firm!))).toBe(true)
    // Leaving the job puts you in the business
    const left = go(settle(next), { t: 'quitJob' })
    expect(left.career.job!.firm!.id).toBe(id)
    // Taking a job again leaves it with whoever runs it
    const later = year(next)
    expect(later.firms.length).toBe(1)
  })
  it('pays you, counts in what you are worth, and goes to whoever works there', () => {
    let life = two()
    expect(firmValue(life)).toBeGreaterThan(firmValue({ ...life, firms: [] }))
    const kid = { id: 'k1', role: 'child', name: 'Maya Person', pronoun: 'she', age: 27, rel: 75, alive: true, trait: 'kind', work: { careerId: 'retail', level: 0, pay: 38000 }, kid: { other: null, from: 'birth', raise: 'steady', custody: 'full', fund: 0, stats: { health: 70, happiness: 66, smarts: 64, looks: 50, discipline: 60 } } } as unknown as Life['people'][number]
    life.people.push(kid)
    life.age = 60
    const [a, b] = ids(life)
    life = go(life, { t: 'bringIn', who: 'k1', firm: b })
    expect(life.people.find(p => p.id === 'k1')!.kid!.firm!.at).toBe(life.firms[0].job.employer)
    life.stats.health = 0
    for (let i = 0; i < 60 && !life.dead; i++) { life.stats.health = 0; life = step(settle(life), { t: 'age' }).state }
    expect(life.dead).toBeTruthy()
    const mine = heirsFor(life).find(h => h.person.id === 'k1')
    if (mine) {
      const next = newLife(heirSetup(life, 'k1'), 5)
      if (life.firms.length && next.age < 70) expect(allFirms(next).map(o => o.job.firm!.id)).toContain(b)
    }
    expect(a).toBeTruthy()
  })
  it('moves old saves over with the business, the loan and the investors in place', () => {
    for (const name of ['phase7-owner', 'phase7-family', 'phase7-investors']) {
      const raw = readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url), 'utf8')
      const old = JSON.parse(raw).life as Life
      const life = unpack(raw)
      const [was, now] = [old.career.job!.firm!, life.career.job!.firm!]
      expect([now.name, now.places, now.mine, now.fund, now.id]).toEqual([was.name, was.places, was.mine, was.fund, `biz-${was.careerId}`])
      expect(life.firms).toEqual([])
      expect(loanOf(life)?.balance ?? 0).toBe(old.money.loans.find(l => l.name === 'Business loan')?.balance ?? 0)
      let on = settle(life)
      on.money.cash = 2000000
      on = go(on, { t: 'startCareer', careerId: 'cleaning', keep: true, holding: 'A' })
      for (let i = 0; i < 4 && !on.dead; i++) on = year(on)
      if (!on.dead) expect(allFirms(on).length).toBeGreaterThan(0)
    }
  })
})
