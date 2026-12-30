import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PURSE } from '../src/engine/data'
import { perform, type Life } from '../src/engine'
import { budget, freeCash, lifestyleCost } from '../src/engine/systems/budget'
import { moneyYear } from '../src/engine/systems/money'
import { canLive, habitNext, helperYear } from '../src/engine/systems/purse'
import { unpack } from '../src/save/format'
import { worker } from './helpers'

const open = (l: Life) => { for (let i = 0; l.pending.length && i < 40; i++) perform(l, { t: 'choose', option: l.pending[0].options.find(o => !o.disabled)!.id }) }
const rich = (pay = 900000) => { const l = worker({ pay, careerId: 'big_law', level: 3 }); l.money.cash = 300000; return l }

describe('one way to live for everybody', () => {
  it('opens the top level to anyone with the income or the savings', () => {
    const l = worker()
    expect(perform(l, { t: 'lifestyle', value: 'star' })).toMatch(/takes an income/)
    expect(perform(rich(), { t: 'lifestyle', value: 'star' })).toBeNull()
    l.money.brokerage = PURSE.star.net
    expect(perform(l, { t: 'lifestyle', value: 'star' })).toBeNull()
    // Losing the money does not change how you live. That is the problem with it
    l.money.brokerage = 0
    expect(canLive(l, 'star')).toBe(true)
  })
  it('costs more at every level, whatever you make', () => {
    for (const pay of [400000, 900000, 5e6, 4e7]) {
      const l = rich(pay)
      const at = (['frugal', 'normal', 'comfortable', 'lavish', 'star'] as const).map(v => lifestyleCost(l, v))
      for (let i = 1; i < 5; i++) expect(at[i], `${pay} ${i}`).toBeGreaterThan(at[i - 1])
    }
  })
  it('still says to the dollar what lands in the bank', () => {
    const l = rich()
    for (const value of ['normal', 'star'] as const) {
      l.lifestyle = value
      const said = freeCash(l)
      const next = habitNext(l, l.career.job!.pay)
      const before = l.money.cash
      moneyYear(l, { salary: l.career.job!.pay, bonus: 0, other: 0 }, { earned: 0, borrowed: 0, paid: 0 }, budget(l).cars)
      expect(Math.abs(l.money.cash / 1.005 - before - said)).toBeLessThan(5)
      expect(l.money.habit).toBe(next)
    }
  })
  it('can break anyone who keeps living it after the pay stops', () => {
    const l = rich()
    l.lifestyle = 'star'
    l.money.habit = 400000
    perform(l, { t: 'quitJob' })
    for (let i = 0; i < 6 && !('went_broke' in l.memory.flags); i++) { open(l); perform(l, { t: 'age' }) }
    expect('went_broke' in l.memory.flags).toBe(true)
    expect(l.lifestyle).not.toBe('star')
  })
  it('does not call a year with money left over going broke', () => {
    const l = rich()
    l.money.habit = 200000
    l.money.cash = 100
    l.money.sheet = { left: 50000, borrowed: 0 } as never
    helperYear(l, 900000)
    expect('went_broke' in l.memory.flags).toBe(false)
  })
})

describe('who looks after it', () => {
  it('takes anyone with enough, in any job', () => {
    const l = worker()
    expect(perform(l, { t: 'adviser', id: 'planner' })).toMatch(/100,000/)
    l.money.brokerage = l.money.basis = 150000
    for (const id of ['planner', 'seller', 'friend', 'none'] as const) expect(perform(l, { t: 'adviser', id })).toBeNull()
    l.memory.flags.fund_gone = l.turn
    expect(perform(l, { t: 'adviser', id: 'friend' })).toBeTruthy()
  })
  it('is worth it with the planner, costs more with the seller, and ends with the friend', () => {
    const after = (id: 'planner' | 'seller' | 'friend') => {
      const l = worker({ pay: 200000 })
      l.money.cash = l.money.brokerage = l.money.basis = 200000
      l.money.who = id
      for (let i = 0; i < 8; i++) { l.turn++; helperYear(l, 200000) }
      return l
    }
    const [good, bad, friend] = [after('planner'), after('seller'), after('friend')]
    const own = (l: Life) => l.money.cash + l.money.brokerage
    expect(own(good)).toBeGreaterThan(own(bad))
    expect(friend.memory.flags.fund_gone).toBeDefined()
    expect(own(friend)).toBeLessThan(own(good))
    expect(good.money.fee).toBeGreaterThan(0)
  })
  it('lets you tell the family it has to stop', () => {
    const l = worker()
    l.money.kin = 80000
    const mom = l.people.find(x => x.role === 'mother' && x.alive)
    const rel = mom?.rel ?? 0
    expect(perform(l, { t: 'stopKin' })).toBeNull()
    expect(l.money.kin).toBe(0)
    if (mom) expect(mom.rel).toBeLessThan(rel)
    expect(perform(l, { t: 'stopKin' })).toBeTruthy()
  })
})

it('moves an old pro over with the same habits, family and fund', () => {
  const file = JSON.parse(readFileSync(new URL('./fixtures/save-v23.json', import.meta.url), 'utf8'))
  file.life.sport.pro = { league: 'nfl', sport: 'football', pos: 'QB', at: 'free', team: '', role: 'bench', deal: null, since: 22, pick: 3, seasons: 4, here: 0, idle: 0, agent: 'small', focus: [], tough: false, winter: false, asked: false, chem: 50, wear: 10, fans: 20, spend: 'star', habit: 700000, kin: 90000, who: 'friend', held: 400000, lent: 30, earned: 1e7, ads: 0, points: 5, rings: 0, mvps: 0, stars: 0, hall: 'open', left: null }
  const l = unpack(JSON.stringify(file))
  expect(l.money).toMatchObject({ habit: 700000, kin: 90000, who: 'friend', held: 400000, lent: 30 })
  expect(l.lifestyle).toBe('star')
  expect(l.sport.pro).not.toHaveProperty('spend')
  expect(l.sport.pro).toMatchObject({ earned: 1e7, seasons: 4 })
})
