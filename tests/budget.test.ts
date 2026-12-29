import { describe, expect, it } from 'vitest'
import { step, type Action, type Life } from '../src/engine'
import { homesCost, rentIncome } from '../src/engine/systems/homes'
import { budget, carsPlan, cushion, freeCash, lifestyleCost } from '../src/engine/systems/budget'
import { moneyYear } from '../src/engine/systems/money'
import { preview } from '../src/engine/trial'
import { effortOf } from '../src/engine/systems/career'
import { listings } from '../src/engine/systems/dealers'
import { homeListings } from '../src/engine/systems/homes'
import { sum } from '../src/engine/util'
import { fixPlace } from '../src/engine/systems/rentals'
import { grad, worker } from './helpers'

/** Runs the money for one year with no surprises, the way the budget says it will go. */
const plainYear = (life: Life) => {
  life.world.stock = life.world.bond = 0
  const pay = life.career.job!.pay * (1 + effortOf(life)!.pay)
  moneyYear(life, { salary: pay, bonus: 0, other: 0 }, { earned: 0, borrowed: 0, paid: 0 }, sum(Object.values(carsPlan(life))), { cost: homesCost(life), rent: rentIncome(life) })
}
const rich = (pay = 140000) => {
  const life = worker({ pay })
  life.age = life.turn = 32
  life.housing = 'alone'
  fixPlace(life)
  life.money.cash = 60000
  life.credit = 780
  life.money.save = { k401: 0.06, roth: 0.5, brokerage: 0.04 }
  return life
}

describe('free cash', () => {
  it('is what lands in the bank when nothing goes wrong', () => {
    for (const pay of [48000, 75000, 140000, 420000]) for (const style of ['frugal', 'normal', 'comfortable'] as const) {
      const life = rich(pay)
      life.lifestyle = style
      const said = freeCash(life)
      if (said < 0) continue
      const before = life.money.cash
      plainYear(life)
      expect(Math.abs(life.money.cash / 1.005 - before - said), `${pay} ${style}`).toBeLessThan(3)
    }
  })
  it('equals pay minus every line above it', () => {
    const b = budget(rich())
    expect(sum(b.income.map(l => l[1])) - b.taxes - b.housing - b.living - b.cars - b.kids - b.school - b.debts - b.saving).toBeCloseTo(b.free, -1)
    for (const p of b.parts) expect(p.lines.length).toBeGreaterThan(0)
  })
  it('drops by exactly what you set aside for investing', () => {
    const life = rich()
    const b = budget(life)
    const r = step(life, { t: 'save', key: 'brokerage', value: life.money.save.brokerage + 5000 / b.base })
    expect(freeCash(r.state)).toBeCloseTo(b.free - 5000, -1)
  })
  it('goes down as the lifestyle goes up', () => {
    const life = rich()
    const at = (['frugal', 'normal', 'comfortable', 'lavish'] as const).map(lifestyle => ({ free: freeCash({ ...life, lifestyle }), cost: lifestyleCost(life, lifestyle) }))
    for (let i = 1; i < 4; i++) {
      expect(at[i].free).toBeLessThan(at[i - 1].free)
      expect(at[i].cost).toBeGreaterThan(at[i - 1].cost)
    }
  })
  it('charges a student for living above room and board', () => {
    const life = grad()
    const r = step(life, { t: 'enroll', id: 'macc' })
    const at = r.error ? null : r.state
    if (!at?.edu.current) return
    expect(freeCash({ ...at, lifestyle: 'lavish' })).toBeLessThan(freeCash({ ...at, lifestyle: 'normal' }))
  })
})

describe('the number on a deal', () => {
  const same = (life: Life, action: Action) => {
    const said = preview(life, action)
    const r = step(life, action)
    expect(r.error).toBeUndefined()
    expect(said!.budget.free).toBe(freeCash(r.state))
    expect(said!.cash).toBe(r.state.money.cash)
    return freeCash(r.state) - freeCash(life)
  }
  it('is the number you have after buying a car', () => {
    const life = rich()
    const l = listings(life, 'new').find(x => x.price < 40000) ?? listings(life, 'private')[0]
    expect(same(life, { t: 'buyCar', listing: l.id, pay: 'loan', down: 8000, months: 60, tradeIn: null })).toBeLessThan(0)
  })
  it('is the number you have after buying a home', () => {
    const life = rich(260000)
    life.money.cash = 200000
    const l = homeListings(life, 'city').find(x => x.price < 500000) ?? homeListings(life, 'starter')[0]
    same(life, { t: 'buyHome', listing: l.id, pay: 'loan', down: Math.round(l.price * 0.2), years: 30, use: 'live' })
  })
  it('leaves the life you have alone', () => {
    const life = rich()
    const was = JSON.stringify(life)
    preview(life, { t: 'invest', amount: 60000 })
    expect(JSON.stringify(life)).toBe(was)
  })
  it('says when nothing would be left for an emergency', () => {
    const life = rich()
    expect(cushion(life, 0).word).toBe('none')
    expect(cushion(life, 60000).word).toBe('fine')
  })
})
