import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { heirSetup, newLife, step, type Firm, type Life, type Person } from '../src/engine'
import { BUSINESSES, FIRMS, careerById } from '../src/engine/data'
import { FIRM_LOAN, bossStanding, equityOf, firmFrom, firmOf, firmPay, handStanding, joinStanding, kinIn, kinPay, levelFor, brandOf, growPlan, mineOf, mostOpen, nextStage, openCost, openStanding, placesFor, priceParts, proceeds, rushOdds, safePace, salesOf, splitOf, stageOf, successorOf, takeOf, titleFor, valueOf } from '../src/engine/firms'
import { closeBooks, firmYear, losePlaces, sync } from '../src/engine/systems/firm'
import { balanceSheet, cashFlow, incomeStatement, normalBook, simpleYear } from '../src/engine/books'
import { heirsOf, summarize } from '../src/engine/systems/score'
import { entryStanding } from '../src/engine/standing'
import { ladder } from '../src/engine/ladder'
import { factsOf } from '../src/engine/plates'
import { firmValue, netWorth } from '../src/engine/util'
import { Rng } from '../src/engine/rng'
import { unpack } from '../src/save/format'
import { check, playLife } from '../sim/bots'
import { nextAction, worker } from './helpers'

type Act = Parameters<typeof step>[1]
const go = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeUndefined(); return r.state }
const no = (life: Life, a: Act) => { const r = step(life, a); expect(r.error, JSON.stringify(a)).toBeTruthy(); expect(r.state).toBe(life); return r.error! }
const settle = (life: Life) => { while (life.pending.length) life = step(life, nextAction(life)).state; return life }
/** An owner with a good name and money in the bank, so only the thing being tested says no. */
function owner(id = 'coffee_shop', over: Partial<Firm> = {}, cash = 2000000): Life {
  const life = worker({ perf: 80 })
  const def = careerById(id)
  life.money.cash = def.startCost! * 3 + 50000
  Object.assign(life, { age: 40, turn: 40, credit: 780 })
  life.career.expYears = 18
  life.career.licenses = ['cpa', 'attorney', 'dentist', 'veterinarian', 'journeyman', 'master_electrician']
  for (const c of BUSINESSES) { life.career.exp[c.group] = 20; life.career.hard[c.group] = 15 }
  const next = go(life, { t: 'startCareer', careerId: id })
  next.pending = []
  next.money.cash = cash
  Object.assign(next.career.job!.firm!, { years: 5, rep: 80, ...over })
  next.career.perf = 80
  sync(next)
  return next
}
const kid = (over: Partial<Person> = {}): Person => ({
  id: 'k1', role: 'child', name: 'Maya Person', pronoun: 'she', age: 27, rel: 75, alive: true, trait: 'kind', work: { careerId: 'retail', level: 0, pay: 38000 },
  kid: { other: null, from: 'birth', raise: 'steady', custody: 'full', fund: 0, stats: { health: 70, happiness: 66, smarts: 64, looks: 50, discipline: 60 } }, ...over,
})
const loanOf = (life: Life) => life.money.loans.find(l => l.name === FIRM_LOAN)?.balance ?? 0

describe('a business you own', () => {
  it('has no top: every place you add pays more, forever', () => {
    for (const def of BUSINESSES) {
      const f = firmFrom(def.id, 0, 'Test', def.levels[0].pay[1], 5)
      let last = 0
      for (const places of [40, 100, 400, 1500, 6000]) {
        const now = takeOf({ ...f, places, boss: 'office', rep: 60 })
        // Past a point new ones take customers from the old ones, but there is always more
        expect(now, `${def.id} at ${places}`).toBeGreaterThan(last * 1.02)
        last = now
      }
      expect(last, def.id).toBeGreaterThan(10000000)
      expect(salesOf({ ...f, places: 6000, boss: 'office', rep: 60 }), def.id).toBeGreaterThan(100000000)
    }
  })
  it('always takes less home than it sells', () => {
    for (const def of BUSINESSES) for (const places of [1, 3, 8, 14, 40, 900]) {
      const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= places)!.id
      const f = { ...firmFrom(def.id, 0, 'Test', def.levels[0].pay[2], 5), places, boss }
      expect(takeOf(f), `${def.id} at ${places}`).toBeLessThan(salesOf(f))
    }
  })
  it('opens one more the moment the list is met, and only then', () => {
    for (const def of BUSINESSES) for (const pay of ['cash', 'loan'] as const) {
      const life = owner(def.id, {}, 9000000)
      // The opening loan is paid off by now
      life.money.loans = []
      const s = openStanding(life, 1, pay)
      expect(s.needs.filter(n => !n.ok), def.id).toEqual([])
      const cost = openCost(firmOf(life)!, 1)
      const [cash, debt, was] = [life.money.cash, loanOf(life), takeOf(firmOf(life)!)]
      const next = go(life, { t: 'grow', n: 1, pay })
      expect(firmOf(next)!.places).toBe(2)
      expect(cash - next.money.cash + loanOf(next) - debt).toBeCloseTo(cost, 0)
      expect(next.money.loans.filter(l => l.name === FIRM_LOAN).length).toBeLessThanOrEqual(1)
      expect(next.career.job!.pay).toBeGreaterThan(was)
      expect(next.career.job!.pay).toBe(takeOf(firmOf(next)!))
    }
    expect(no(owner('coffee_shop', {}, 100), { t: 'grow', n: 1, pay: 'cash' })).toMatch(/money/)
    for (const n of [0, -1, 1.5, Number.NaN]) no(owner('coffee_shop'), { t: 'grow', n, pay: 'cash' })
    no(worker(), { t: 'grow', n: 1, pay: 'cash' })
  })
  it('has no limit on how many open at once, only what you can pay or borrow', () => {
    const life = owner('coffee_shop', {}, 50000000)
    const most = mostOpen(life, 'cash')
    expect(most).toBeGreaterThan(100)
    expect(openStanding(life, most, 'cash').status).toBe('ready')
    expect(openStanding(life, most + 1, 'cash').status).toBe('no')
    let next = go(life, { t: 'grow', n: 60, pay: 'cash' })
    expect(firmOf(next)!.places).toBe(61)
    // Nobody runs sixty of anything alone, so the head office comes with them
    expect(firmOf(next)!.boss).toBe('office')
    next = go(next, { t: 'grow', n: 3, pay: 'cash' })
    expect(firmOf(next)!.opened!.n).toBe(63)
    check(next)
  })
  it('says what it costs, who it takes and what could go wrong before you say yes', () => {
    const [weak, strong] = [owner('restaurant', { places: 10, boss: 'manager', rep: 30, brand: 0 }), owner('restaurant', { places: 10, boss: 'manager', rep: 90, brand: 70 })]
    const [a, b] = [growPlan(weak, 8, 'loan'), growPlan(strong, 8, 'loan')]
    expect(a.odds).toBeGreaterThan(b.odds)
    expect(a.cost).toBeGreaterThan(b.cost)
    expect(a.down).toBeGreaterThan(b.down)
    expect(a.fill).toBeLessThan(b.fill)
    expect(a.people).toBeGreaterThan(0)
    expect(a.boss?.id).toBe('office')
    expect(growPlan(strong, 1, 'cash')).toMatchObject({ word: 'Steady', odds: 0, lose: null, loan: 0 })
    expect(safePace(firmOf(strong)!)).toBeGreaterThan(safePace(firmOf(weak)!))
  })
  it('punishes a rush with a weak name: closings, reviews and debt', () => {
    let failed = 0
    for (let seed = 1; seed <= 30; seed++) {
      let life = owner('restaurant', { places: 5, boss: 'manager', rep: 35, brand: 0 }, 10000000)
      life = go(life, { t: 'grow', n: 20, pay: 'loan' })
      life.money.cash = 0
      const [debt, rep, bossed] = [loanOf(life), firmOf(life)!.rep, rushOdds(firmOf(life)!, 20, 5)]
      expect(bossed).toBeGreaterThan(0.6)
      firmYear(life, new Rng(seed), 0)
      const f = firmOf(life)
      if (!f || f.places >= 20) continue
      failed++
      expect(loanOf(life)).toBeGreaterThan(debt)
      expect(f.rep).toBeLessThan(rep + 5)
      expect(life.log.some(e => /never found their feet/.test(e.text))).toBe(true)
    }
    expect(failed).toBeGreaterThan(15)
  })
  it('builds a name from the neighborhood to the whole country, and each step is worth more', () => {
    const f = firmOf(owner('coffee_shop', { places: 60, boss: 'office', brand: 0 }))!
    let last = takeOf(f)
    for (const [i, s] of FIRMS.brand.stages.entries()) {
      const at = { ...f, brand: s.from }
      expect(stageOf(at).id).toBe(s.id)
      if (i) { expect(takeOf(at)).toBeGreaterThan(last); expect(openCost(at, 1)).toBeLessThan(openCost(f, 1)) }
      last = takeOf(at)
    }
    expect(nextStage({ ...f, brand: 100 })).toBeNull()
    const run = (habits: boolean) => {
      const life = owner('coffee_shop', { places: 4, boss: 'manager', brand: 0, rep: 50 })
      if (habits) for (const h of FIRMS.habits) Object.assign(life, go(life, { t: 'firmHabit', id: h.id, on: true }))
      const before = takeOf(firmOf(life)!)
      const rng = new Rng(9)
      for (let i = 0; i < 6 && firmOf(life); i++) { life.turn++; firmYear(life, rng, 0) }
      return { f: firmOf(life)!, before }
    }
    const [plain, good] = [run(false), run(true)]
    expect(good.before).toBeLessThan(plain.before)
    expect(good.f.rep).toBeGreaterThan(plain.f.rep + 8)
    expect(brandOf(good.f)).toBeGreaterThan(brandOf(plain.f))
  })
  it('pays what a business that size really pays, for every kind', () => {
    // Forty-eight used car lots selling most of a hundred million dollars a year
    const lots: Firm = { ...firmFrom('used_lot', 0, 'Test', 72000, 14), places: 48, boss: 'office', rep: 70, brand: 55 }
    lots.base = Math.round(lots.base * 1.35)
    expect(salesOf(lots)).toBeGreaterThan(75000000)
    expect(takeOf(lots)).toBeGreaterThan(5000000)
    expect(takeOf(lots)).toBeLessThan(9000000)
    expect(valueOf(lots, 70)).toBeGreaterThan(50000000)
    for (const def of BUSINESSES) {
      const f: Firm = { ...firmFrom(def.id, 0, 'Test', def.levels[0].pay[1], 12), places: 48, boss: 'office', rep: 68, brand: 55 }
      const [margin, times] = [takeOf(f) / salesOf(f), valueOf(f, 70) / takeOf(f)]
      expect(margin, def.id).toBeGreaterThan(0.03)
      expect(margin, def.id).toBeLessThan(0.3)
      expect(times, def.id).toBeGreaterThan(4)
      expect(times, def.id).toBeLessThan(18)
      const s = splitOf(f)
      expect(s.goods + s.wages + s.other + s.boss + s.habits + s.profit, def.id).toBe(s.sales)
      expect(Math.min(s.goods, s.wages, s.other, s.boss), def.id).toBeGreaterThanOrEqual(0)
    }
  })
  it('keeps books that add up to the dollar, year after year', () => {
    for (const id of ['coffee_shop', 'used_lot', 'startup', 'dental_practice']) {
      let life = settle(go(owner(id, { rep: 75 }, 30000000), { t: 'firmKeep', value: 'some' }))
      for (let y = 0; y < 9 && firmOf(life) && !life.dead; y++) {
        const f = firmOf(life)!
        const pay = y % 4 || openStanding(life, 1 + (y % 3), 'loan').status !== 'ready' ? 'cash' : 'loan'
        if (y % 2 === 0) life = go(life, { t: 'grow', n: 1 + (y % 3), pay })
        if (y === 5 && f.fund > 1000) life = go(life, { t: 'firmDraw', amount: Math.round(f.fund / 2) })
        const before = firmOf(life)!.books?.at(-1)
        life = step(life, { t: 'age' }).state
        while (life.pending.length) { const p = life.pending[0]; life = step(life, p.kind === 'firmCall' ? { t: 'choose', option: 'no' } : nextAction(life)).state }
        const now = firmOf(life)
        if (!now) break
        const b = now.books!.at(-1)!
        const of = (list: { id: string; amount: number }[], k: string) => list.find(l => l.id === k)?.amount ?? 0
        const sheet = balanceSheet(b)
        expect(b.loan).toBeCloseTo(loanOf(life), -1)
        expect(of(sheet, 'assets')).toBe(of(sheet, 'loan') + of(sheet, 'equity'))
        const flow = cashFlow(b)
        const parts = flow.filter(l => !l.total && l.id !== 'start').reduce((n, l) => n + l.amount, 0)
        expect(parts, `${id} ${y}`).toBe(b.cash - b.was)
        expect(of(flow, 'start') + of(flow, 'change')).toBe(b.cash)
        const income = incomeStatement(b)
        expect(income.filter(l => !l.total).reduce((n, l) => n + l.amount, 0)).toBe(of(income, 'net'))
        if (before) {
          // What the owners have grows by the profit and what they put in, and shrinks by what they take out
          const eq = (x: typeof b) => x.cash + x.stock + x.gear - x.loan
          expect(b.was).toBe(before.cash)
          expect(eq(b) - eq(before)).toBeCloseTo(of(income, 'net') + b.putIn - b.others - (of(flow, 'covered') ? -of(flow, 'covered') : -of(flow, 'drew')), -1)
        }
        const plain = simpleYear(life, now, b)
        expect(of(plain, 'sales') + of(plain, 'costs') + of(plain, 'staff') + of(plain, 'loans')).toBe(of(plain, 'profit'))
      }
    }
    const fresh = go(owner(), { t: 'firmStaff', value: 'right' })
    expect(balanceSheet(normalBook(fresh, firmOf(fresh)!)).length).toBeGreaterThan(3)
  })
  it('sells for more when it is bigger, better known and runs without you, and shows every dollar that comes out', () => {
    const life = owner('auto_shop', { places: 12, boss: 'manager', brand: 40 })
    const f = firmOf(life)!
    const v = (over: Partial<Firm>) => valueOf({ ...f, ...over }, 75)
    expect(v({ places: 30, boss: 'office' }) / 30).toBeGreaterThan(v({}) / 12)
    expect(v({ rep: 90 })).toBeGreaterThan(v({ rep: 40 }))
    expect(v({ brand: 60 })).toBeGreaterThan(v({ brand: 0 }))
    expect(priceParts({ ...f, boss: 'you' }, 75).runs).toBeLessThan(priceParts(f, 75).runs)
    const offers = go(life, { t: 'firmBids' })
    no(offers, { t: 'firmBids' })
    const list = firmOf(offers)!.bids!.list
    expect(list.length).toBeGreaterThan(1)
    const bid = list.find(b => FIRMS.sale.buyers.find(x => x.id === b.id)!.part === 1)!
    const q = proceeds(offers, bid.price)
    expect(q.price - q.fee - q.tax - q.debt).toBe(q.keep)
    const sold = go(offers, { t: 'firmSell', id: bid.id })
    expect(firmOf(sold)).toBeNull()
    expect(sold.money.cash - offers.money.cash).toBeCloseTo(q.keep, -1)
    expect(loanOf(sold)).toBeCloseTo(loanOf(offers) - q.debt, 0)
    check(sold)
  })
  it('lets you ask for more, sell part and stay on', () => {
    const life = owner('dental_practice', { places: 20, boss: 'office', brand: 40 })
    let offers = go(life, { t: 'firmBids' })
    const equity = firmOf(offers)!.bids!.list.find(b => b.id === 'equity')!
    expect(equity).toBeTruthy()
    const pushed = go(offers, { t: 'firmPush', id: 'piece' })
    const after = firmOf(pushed)!.bids!.list.find(b => b.id === 'piece')
    expect(!after || after.pushed).toBe(true)
    if (after) no(pushed, { t: 'firmPush', id: 'piece' })
    const part = go(offers, { t: 'firmSell', id: 'equity' })
    expect(mineOf(firmOf(part)!)).toBeCloseTo(0.3, 5)
    expect(part.career.job!.pay).toBe(takeOf(firmOf(part)!))
    expect(part.career.job!.pay).toBeLessThan(life.career.job!.pay)
    expect(part.money.cash).toBeGreaterThan(offers.money.cash)
    check(part)
    let later = part
    for (let i = 0; i < 4 && firmOf(later); i++) { later = step(later, { t: 'age' }).state; while (later.pending.length) later = step(later, later.pending[0].kind === 'firmCall' ? { t: 'choose', option: 'no' } : nextAction(later)).state; check(later) }
    offers = go(part.turn === life.turn ? { ...part, turn: part.turn + 1 } : part, { t: 'firmBids' })
    expect(firmOf(offers)!.bids!.list.every(b => FIRMS.sale.buyers.find(x => x.id === b.id)!.part === 1)).toBe(true)
  })
  it('gets a call now and then, and every answer holds up', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed < 60 && seen.size < 3; seed++) {
      const life = owner('gym', { places: 25, boss: 'office', brand: 60 })
      firmYear(life, new Rng(seed), 0)
      closeBooks(life)
      const card = life.pending.find(p => p.kind === 'firmCall')
      if (!card) continue
      expect(card.text).not.toMatch(/[{}]|undefined/)
      life.pending = [card]
      for (const option of ['sell', 'push', 'no']) {
        const next = go(life, { t: 'choose', option })
        seen.add(option)
        check(next)
        if (option === 'no') expect(firmOf(next)).not.toBeNull()
        for (const p of next.pending.filter(x => x.kind === 'firmCall')) expect(p.options.map(o => o.id)).toEqual(['sell', 'no'])
      }
    }
    expect(seen.size).toBe(3)
  })
  it('asks for somebody to run it once it is too big for one person', () => {
    const life = owner('coffee_shop', { places: 3 })
    expect(growPlan(life, 1, 'cash').boss?.id).toBe('manager')
    const helped = go(life, { t: 'firmBoss', value: 'manager' })
    expect(helped.career.job!.pay).toBeLessThan(life.career.job!.pay)
    expect(growPlan(helped, 1, 'cash').boss).toBeNull()
    expect(bossStanding(owner('coffee_shop', { places: 9, boss: 'manager' }), 'you').status).toBe('no')
    no(owner('cleaning', { base: 20000 }), { t: 'firmBoss', value: 'office' })
  })
  it('changes your title with its size, and the ladder shows the same steps', () => {
    for (const def of BUSINESSES) {
      const rungs = ladder(owner(def.id), def.id)
      expect(rungs.at(-1)!.open, def.id).toBe(true)
      for (let l = 0; l < def.levels.length; l++) {
        const places = placesFor(def, l)
        expect(levelFor(def, places)).toBe(l)
        expect(titleFor(def, places)).toBe(def.levels[l].title)
        if (l) expect(firmPay(def, l)[1], `${def.id} ${l}`).toBeGreaterThan(firmPay(def, l - 1)[1])
      }
      expect(def.levels.map(l => l.title)).not.toContain(titleFor(def, FIRMS.national))
      expect(titleFor(def, 4000)).toBe(titleFor(def, FIRMS.national))
    }
  })
  it('lets you save in the business after its taxes, spend it on the next place, or take it out', () => {
    let life = go(owner('auto_shop'), { t: 'firmKeep', value: 'most' })
    const r = firmYear(life, new Rng(4), 0)
    const f = firmOf(life)!
    expect(f.fund).toBeCloseTo(f.last!.take * 0.6 * (1 - FIRMS.taxes.rate), -1)
    expect(r.salary + f.fund / (1 - FIRMS.taxes.rate)).toBeCloseTo(f.last!.take, -1)
    f.fund = 100000
    expect(valueOf(f, 80) - valueOf({ ...f, fund: 0 }, 80)).toBeCloseTo(100000, -2)
    const cash = life.money.cash
    const out = go(life, { t: 'firmDraw', amount: 40000 })
    expect(out.money.cash - cash).toBe(40000)
    expect(firmOf(out)!.fund).toBe(60000)
    no({ ...life, career: { ...life.career, job: { ...life.career.job!, firm: { ...f, fund: 0 } } } }, { t: 'firmDraw', amount: 500 })
    life = go(life, { t: 'grow', n: 1, pay: 'cash' })
    expect(firmOf(life)!.fund).toBe(0)
    expect(cash - life.money.cash).toBe(openCost(f, 1) - 100000)
  })
  it('can lose places and climb back without a second party for the same title', () => {
    const life = owner('coffee_shop', { places: 2, most: 2 })
    const up = go(life, { t: 'grow', n: 1, pay: 'cash' })
    const count = (l: Life) => l.log.filter(e => /big enough now/.test(e.text)).length
    expect(count(up)).toBe(1)
    losePlaces(up, 1)
    expect(up.career.job!.level).toBe(0)
    up.turn += 3
    expect(count(go(up, { t: 'grow', n: 1, pay: 'cash' }))).toBe(1)
  })
  it('is why a used car lot is the way into a dealership', () => {
    const life = owner('used_lot', {}, 20000000)
    life.career.exp = { sales: 9 }
    life.career.hard = { sales: 6 }
    expect(entryStanding(life, careerById('car_dealership'), 0).status).toBe('ready')
    expect(BUSINESSES.map(b => b.id)).toEqual(expect.arrayContaining(['used_lot', 'car_dealership']))
  })
  it('stays rare at the top, even for somebody who only does this', () => {
    const best = Array.from({ length: 12 }, (_, i) => playLife('restaurant', 'saver', 700 + i, { wealth: 'middle', drive: 'steady', family: true }).career.best?.sales ?? 0)
    expect(best.filter(s => s >= 100000000).length).toBe(0)
  }, 60000)
})

describe('family in the business', () => {
  const both = (over: Partial<Person> = {}, firm: Partial<Firm> = {}) => { const life = owner('coffee_shop', firm); life.age = life.turn = 56; life.people.push(kid(over)); return life }
  it('brings in a grown child who would come, at a real wage', () => {
    const life = both()
    expect(joinStanding(life, life.people.at(-1)!).status).toBe('ready')
    const next = go(life, { t: 'bringIn', who: 'k1' })
    const p = next.people.find(x => x.id === 'k1')!
    expect(p.work).toMatchObject({ careerId: 'coffee_shop', pay: kinPay(firmOf(next)!) })
    expect(kinIn(next).map(x => x.id)).toEqual(['k1'])
    no(next, { t: 'bringIn', who: 'k1' })
    no(both({ age: 15 }), { t: 'bringIn', who: 'k1' })
    no(both({ rel: 20 }), { t: 'bringIn', who: 'k1' })
    no(both({ work: { careerId: 'medicine', level: 4, pay: 400000 } }), { t: 'bringIn', who: 'k1' })
    no(both(), { t: 'bringIn', who: 'nobody' })
  })
  it('asks for the license where the work takes one', () => {
    const life = owner('dental_practice')
    life.people.push(kid(), kid({ id: 'k2', work: { careerId: 'dentist', level: 0, pay: 40000 } }))
    expect(joinStanding(life, life.people.at(-2)!).status).toBe('no')
    expect(joinStanding(life, life.people.at(-1)!).status).toBe('ready')
  })
  it('hands over a business that is running, loan and all, and it keeps running', () => {
    let life = go(both({}, { places: 3, boss: 'manager' }), { t: 'grow', n: 1, pay: 'loan' })
    life = go(life, { t: 'bringIn', who: 'k1' })
    expect(no(life, { t: 'handOver', who: 'k1' })).toMatch(/[Yy]ears/)
    life.age += 3; life.turn += 3
    expect(handStanding(life, kinIn(life)[0]).status).toBe('ready')
    const [debt, worth] = [loanOf(life), netWorth(life)]
    expect(debt).toBeGreaterThan(0)
    const next = go(life, { t: 'handOver', who: 'k1' })
    const mine = next.people.find(p => p.id === 'k1')!.kid!.firm!
    expect(mine.owns).toMatchObject({ places: 4, name: firmOf(life)!.name })
    expect(mine.debt).toBeCloseTo(debt, 0)
    expect(loanOf(next)).toBe(0)
    expect(next.career.job).toBeNull()
    expect(next.career.retired).toBe(true)
    expect(netWorth(next)).toBeLessThan(worth)
    expect(factsOf(next).handedDown).toBe(1)
    let later = settle(next)
    for (let i = 0; i < 6 && !later.dead; i++) { later = settle(step(later, { t: 'age' }).state); check(later) }
    expect(later.log.some(e => /sent (you|me)|from the business|share of/i.test(e.text) && e.age > next.age)).toBe(true)
  })
  it('leaves the business to the child who works in it, and splits the rest', () => {
    let life = both()
    life.people.push(kid({ id: 'k2', name: 'Leo Person', pronoun: 'he' }))
    life = go(life, { t: 'bringIn', who: 'k1' })
    expect(successorOf(life)?.id).toBe('k1')
    const [a, b] = ['k1', 'k2'].map(id => heirsOf(life).find(h => h.person.id === id)!)
    expect(a.firm).toBeCloseTo(equityOf(life), -1)
    expect(a.share - a.firm!).toBeCloseTo(b.share, -1)
    expect(heirsOf(life).reduce((n, h) => n + h.share, 0)).toBeCloseTo(Math.max(0, netWorth(life)), -1)
    life.dead = summarize(life, 'a stroke')
    const heir = newLife(heirSetup(life, 'k1'), 3)
    expect(firmOf(heir)).toMatchObject({ name: firmOf(life)!.name, places: firmOf(life)!.places })
    expect(heir.career.job!.pay).toBe(takeOf(firmOf(heir)!))
    expect(factsOf(heir).firmPlaces).toBe(0)
    check(heir)
    const other = newLife(heirSetup(life, 'k2'), 3)
    expect(firmOf(other)).toBeNull()
    expect(other.pending.some(p => p.kind === 'firm')).toBe(false)
  })
  it('asks a child what to do with it when nobody works there, and either answer holds up', () => {
    const life = both()
    life.dead = summarize(life, 'a stroke')
    const heir = newLife(heirSetup(life, 'k1'), 3)
    const card = heir.pending.find(p => p.kind === 'firm')!
    expect(card.options.map(o => o.id)).toEqual(['run', 'sell'])
    expect(card.options.some(o => !o.disabled)).toBe(true)
    const at = (option: string) => { let l = heir; while (l.pending[0]?.kind !== 'firm') l = step(l, nextAction(l)).state; return go(l, { t: 'choose', option }) }
    const sold = at('sell')
    expect(firmOf(sold)).toBeNull()
    expect(sold.career.job?.careerId).toBe(heir.career.job?.careerId)
    const ran = at('run')
    expect(firmOf(ran)!.name).toBe(firmOf(life)!.name)
    expect(netWorth(ran)).toBeGreaterThan(0)
    check(ran)
  })
})

describe('businesses in old saves', () => {
  it('get a size from their title and keep about the same pay', () => {
    for (const def of BUSINESSES) for (let level = 0; level < def.levels.length; level++) {
      const pay = firmPay(def, level)[1]
      const f = firmFrom(def.id, level, 'Old Place', pay, 9)
      expect(f.places).toBe(placesFor(def, level))
      expect(Math.abs(takeOf(f) / pay - 1), `${def.id} ${level}`).toBeLessThan(0.02)
    }
    // Pay from an old save can be anything, down to next to nothing
    for (const pay of [1000, 9000, 25000, 3000000]) expect(firmFrom('restaurant', 2, 'Old Place', pay, 9).base).toBeGreaterThan(0)
  })
  it('open and play on', () => {
    const life = unpack(readFileSync('tests/fixtures/save-v18.json', 'utf8'))
    expect(firmOf(life)!.places).toBe(3)
    expect(firmValue(life)).toBeGreaterThan(0)
    check(settle(step(settle(life), { t: 'age' }).state))
  })
})
