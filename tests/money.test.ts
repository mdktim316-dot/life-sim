import { describe, expect, it } from 'vitest'
import { CARS, LOANS, TAXES, balance, carModel } from '../src/engine/data'
import { federalTax, grossUp, k401Limit, payrollTax, rothLimit, socialSecurity, stateTax } from '../src/engine/systems/taxes'
import { incomePlanYearly, monthlyPayment, payYear, tieredYears, totalInterest } from '../src/engine/systems/loans'
import { splitEstate } from '../src/engine/systems/body'
import { buyCar, valueAfterYear } from '../src/engine/systems/cars'
import { moneyYear } from '../src/engine/systems/money'
import { carsValue, netWorth } from '../src/engine/util'
import { perform, type Loan } from '../src/engine'
import { charge } from '../src/engine/systems/wallet'
import { worker } from './helpers'

describe('taxes', () => {
  it('charges nothing under the standard deduction', () => {
    expect(federalTax(16600)).toBe(0)
    expect(federalTax(0)).toBe(0)
  })
  it('matches a 2027 single filer worked out by hand', () => {
    // $100,000 - $16,600 = $83,400. 10% of 12,800, 12% of the next 39,225, 22% of the last 31,375
    expect(federalTax(100000)).toBeCloseTo(1280 + 4707 + 6902.5, 2)
  })
  it('is progressive: a raise never lowers take-home pay', () => {
    let last = -1
    for (let pay = 0; pay <= 2_000_000; pay += 2500) {
      const home = pay - federalTax(pay) - payrollTax(pay) - stateTax(pay, 'CA')
      expect(home).toBeGreaterThan(last)
      last = home
    }
  })
  it('stops Social Security tax at the wage base and doubles it for the self-employed', () => {
    const base = TAXES.payroll.wageBase
    expect(payrollTax(base + 10000) - payrollTax(base)).toBeLessThan(10000 * 0.03)
    expect(payrollTax(100000)).toBeCloseTo(7650, 2)
    expect(payrollTax(100000, true)).toBeCloseTo(15300, 2)
  })
  it('charges no state income tax in Texas, Florida, Washington or Tennessee', () => {
    for (const s of ['TX', 'FL', 'WA', 'TN']) expect(stateTax(200000, s)).toBe(0)
    expect(stateTax(200000, 'NY')).toBeGreaterThan(5000)
  })
  it('phases out the Roth and adds catch-up room at 50', () => {
    const [lo, hi] = TAXES.retirement.rothPhaseOutSingle
    expect(rothLimit(30, lo - 1)).toBe(TAXES.retirement.iraLimit)
    expect(rothLimit(30, hi + 1)).toBe(0)
    expect(rothLimit(30, (lo + hi) / 2)).toBeCloseTo(TAXES.retirement.iraLimit / 2, -2)
    expect(k401Limit(50)).toBeGreaterThan(k401Limit(49))
  })
  it('grosses up a withdrawal so the right amount is left', () => {
    const w = grossUp(40000, 20000, 'IL', 0.1)
    const kept = w - (federalTax(20000 + w) - federalTax(20000)) - (stateTax(20000 + w, 'IL') - stateTax(20000, 'IL')) - w * 0.1
    expect(kept).toBeCloseTo(40000, 0)
  })
  it('pays more Social Security for more years and more pay, up to a cap', () => {
    const years = (n: number, pay: number) => Array(n).fill(pay)
    expect(socialSecurity(years(9, 80000))).toBe(0)
    expect(socialSecurity(years(35, 80000))).toBeGreaterThan(socialSecurity(years(20, 80000)))
    expect(socialSecurity(years(35, 5_000_000))).toBe(socialSecurity(years(35, TAXES.payroll.wageBase)))
  })
})

describe('loan amortization', () => {
  const loan = (principal: number, rate: number, months: number): Loan => ({
    id: 'x', kind: 'auto', name: 'Test loan', original: principal, balance: principal, rate, months, monthsLeft: months, payment: monthlyPayment(principal, rate, months), interestPaid: 0, status: 'repay', missed: 0,
  })
  it('matches a known payment: $20,000 at 6% for 60 months is $386.66', () => {
    expect(monthlyPayment(20000, 0.06, 60)).toBeCloseTo(386.66, 2)
    expect(monthlyPayment(12000, 0, 24)).toBe(500)
    expect(monthlyPayment(0, 0.06, 60)).toBe(0)
  })
  it('ends at exactly zero after the last payment and charges the interest it quoted', () => {
    const l = loan(20000, 0.06, 60)
    let paid = 0
    for (let y = 0; y < 5; y++) paid += payYear(l).paid
    expect(l.balance).toBe(0)
    expect(l.interestPaid).toBeCloseTo(totalInterest(20000, 0.06, 60), 0)
    expect(paid).toBeCloseTo(20000 + l.interestPaid, 0)
  })
  it('costs more in total over 72 months than 36', () => {
    expect(totalInterest(40000, 0.0881, 72)).toBeGreaterThan(totalInterest(40000, 0.0881, 36) * 1.9)
    expect(monthlyPayment(40000, 0.0881, 72)).toBeLessThan(monthlyPayment(40000, 0.0881, 36))
  })
  it('scales the income plan from 1% to 10% of pay and the standard plan by balance', () => {
    expect(incomePlanYearly(25000) / 25000).toBeCloseTo(0.02, 3)
    expect(incomePlanYearly(150000)).toBeCloseTo(15000, 0)
    expect(incomePlanYearly(400000)).toBeCloseTo(40000, 0)
    expect(tieredYears(20000)).toBe(10)
    expect(tieredYears(300000)).toBe(25)
  })
})

describe('investment growth', () => {
  it('grows the balance by the market and new money by half a year', () => {
    const life = worker({ pay: 100000 })
    life.money.k401 = 50000
    life.money.save = { k401: 0.1, roth: 0, brokerage: 0 }
    life.world.stock = 0.1
    moneyYear(life, { salary: 100000, bonus: 0, other: 0 }, { earned: 0, borrowed: 0, paid: 0 }, 0)
    const added = 10000 + life.money.sheet!.match
    expect(life.money.k401).toBeCloseTo(50000 * 1.1 + added * 1.05, 0)
  })
  it('never contributes past the legal limits', () => {
    const life = worker({ pay: 900000 })
    life.money.save = { k401: 0.5, roth: 1, brokerage: 0 }
    moneyYear(life, { salary: 900000, bonus: 0, other: 0 }, { earned: 0, borrowed: 0, paid: 0 }, 0)
    expect(life.money.sheet!.k401).toBeLessThanOrEqual(k401Limit(life.age))
    expect(life.money.sheet!.roth).toBe(0)
  })
  it('accounts for every dollar: in minus out equals the change in net worth', () => {
    const life = worker({ pay: 95000 })
    life.money.cash = 20000
    life.money.save = { k401: 0.08, roth: 1, brokerage: 0.05 }
    life.world.stock = 0
    life.world.bond = 0
    const before = netWorth(life)
    moneyYear(life, { salary: 95000, bonus: 4000, other: 0 }, { earned: 0, borrowed: 0, paid: 0 }, 3000)
    const s = life.money.sheet!
    const interestOnCash = (life.money.cash / 1.005) * 0.005
    const expected = 95000 + 4000 + s.match - s.fedTax - s.payroll - s.stateTax - s.housing - s.living - s.health - s.cars - s.interest - s.leak
    expect(netWorth(life) - before).toBeCloseTo(expected + interestOnCash, -1)
  })
})

describe('surprise bills', () => {
  const setUp = (age: number) => {
    const life = worker()
    life.age = age
    Object.assign(life.money, { cash: 100, brokerage: 0, basis: 0, roth: 0, rothBasis: 0, k401: 500000, card: 0 })
    return life
  }
  it('come out of retirement money before a card once you are 60', () => {
    const life = setUp(70)
    expect(charge(life, 5000)).toBe('retirement')
    expect(life.money.card).toBe(0)
    expect(life.money.loans).toHaveLength(0)
    expect(life.money.k401).toBeLessThan(500000 - 4900)
  })
  it('never raid the 401(k) without asking before that', () => {
    const life = setUp(40)
    charge(life, 5000)
    expect(life.money.k401).toBe(500000)
  })
})

describe('car value', () => {
  it('always falls, never below zero, and settles at a floor', () => {
    for (const model of CARS) {
      let value = model.price
      for (let y = 1; y <= 30; y++) {
        const next = valueAfterYear(model, value, model.age + y, 70, model.isNew && y === 1)
        expect(next).toBeLessThanOrEqual(value)
        expect(next).toBeGreaterThan(0)
        value = next
      }
    }
  })
  it('hits a new car hardest in the first year', () => {
    const z = carModel('z06_2027')
    expect(valueAfterYear(z, z.price, 1, 95, true)).toBeLessThanOrEqual(valueAfterYear(z, z.price, 1, 95, false))
  })
  it('gives back what is left when a trade-in is worth more than the next car', () => {
    const life = worker({ pay: 200000 })
    life.garage = []
    life.money.cash = 200000
    expect(buyCar(life, 'c8_2021', 'red', 'cash', 0, 0, null)).toBeNull()
    const cash = life.money.cash
    const trade = life.garage[0].value * balance(life).carLife.tradeShare
    const corolla = carModel('corolla_2012').price
    expect(buyCar(life, 'corolla_2012', 'red', 'cash', 0, 0, life.garage[0].id)).toBeNull()
    expect(life.garage).toHaveLength(1)
    expect(carsValue(life)).toBe(corolla)
    expect(life.money.cash - cash).toBeCloseTo(trade - corolla * (1 + LOANS.autoRules.salesTax), -1)
  })
  it('punishes skipped maintenance', () => {
    const c = carModel('bmw3_2020')
    expect(valueAfterYear(c, c.price, 7, 25, false)).toBeLessThan(valueAfterYear(c, c.price, 7, 90, false))
  })
})

describe('inheritance', () => {
  it('pays debts first and splits the rest to the dollar', () => {
    expect(splitEstate(100000, 40000, 3)).toEqual([20000, 20000, 20000])
    const odd = splitEstate(100, 0, 3)
    expect(odd).toEqual([34, 33, 33])
    expect(odd.reduce((a, b) => a + b)).toBe(100)
  })
  it('never passes debt to the heirs', () => {
    expect(splitEstate(10000, 50000, 2)).toEqual([0, 0])
    expect(splitEstate(10000, 0, 0)).toEqual([])
  })
})

describe('goals', () => {
  it('refuse an exact copy of a goal you are already working on', () => {
    const life = worker()
    const goal = { t: 'addGoal', kind: 'networth', target: 1000000, byAge: 60 } as const
    expect(perform(life, goal)).toBeNull()
    expect(perform(life, { ...goal, byAge: 50 })).toMatch(/already/)
    expect(life.money.goals).toHaveLength(1)
  })
})
