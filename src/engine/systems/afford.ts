// Can you afford it? One answer for the whole game: every kind of income, what you could really reach, and how many years it lasts.
import { TAXES, balance } from '../data'
import type { Life } from '../types'
import { valueOf } from '../firms'
import { clamp, homeDebt, homesValue, money, stockValue, sum } from '../util'
import { budget, type Budget } from './budget'
import { isFederal } from './loans'
import { spouseOf } from './people'
import { grossUp, socialSecurity } from './taxes'

/** fine: income covers it. calm: savings do, for life. some: savings do, for a while. soon: they run out before long. */
export type AffordLevel = 'fine' | 'calm' | 'some' | 'soon'
export interface Afford {
  level: AffordLevel
  /** What a year is short by. Zero when income covers it */
  gap: number
  income: number
  /** What you could spend today: cash, investments after tax, and retirement money you are allowed to touch after tax and penalty */
  cash: number; stocks: number; retire: number; reach: number
  /** Retirement money that opens up later, and wealth you can't buy groceries with */
  later: number; home: number; firm: number
  /** Years it lasts and how old you would be. Null when it outlives you */
  years: number | null; age: number | null
}
const A = (life: Life) => balance(life).afford

/** What selling the investments would leave after the tax on the gain. */
export function stocksAfterTax(life: Life): number {
  const m = life.money
  const gain = m.brokerage > 0 ? clamp(1 - m.basis / m.brokerage, 0, 1) : 0
  return (m.brokerage + stockValue(life)) * (1 - gain * TAXES.capitalGains.rate)
}
/** What a dollar of 401(k) leaves after tax, when this much is needed every year. */
function kept(life: Life, need: number, penalty: number): number {
  const other = Math.max(0, budget(life).base)
  const want = Math.max(20000, need)
  return clamp(want / grossUp(want, other, life.city, penalty, spouseOf(life) ? 'married' : 'single'), 0.4, 1)
}

/** Looks at the year ahead from today's settings. Pass the life after a purchase to judge the purchase. */
export function afford(life: Life, b: Budget = budget(life), free = b.free): Afford {
  const m = life.money
  const rules = A(life)
  const free60 = TAXES.retirement.penaltyFreeAge
  const open = life.age >= free60
  const gap = Math.max(0, -free)
  const cash = Math.max(0, m.cash)
  const stocks = stocksAfterTax(life)
  // Before 60 what you put in a Roth is yours, and the rest of retirement money can be had at a price once you stop working
  const early = life.career.retired && !open
  const k401 = m.k401 + m.firmCapital
  const now = open || early ? m.k401 * kept(life, gap, open ? 0 : TAXES.retirement.earlyPenalty) + (open ? m.roth : m.rothBasis) : m.rothBasis
  const all = k401 * kept(life, gap, 0) + m.roth
  const later = open ? 0 : Math.max(0, all - now)
  const out = { gap, income: sum(b.income.map(l => l[1])), cash, stocks, retire: now, reach: cash + stocks + now, later, home: Math.max(0, homesValue(life) - homeDebt(life)), firm: life.career.job?.firm ? valueOf(life.career.job.firm, life.career.perf) : 0 }
  if (gap < rules.small) return { ...out, gap: gap < 1 ? 0 : gap, level: 'fine', years: null, age: null }

  // Year by year: loans end, Social Security starts, retirement money opens up, and what is invested grows a little
  const claim = TAXES.socialSecurity.claimAge
  const benefit = m.benefit > 0 || life.age >= claim ? 0 : socialSecurity(life.career.earnings) * rules.benefitKept
  const debts = m.loans.filter(l => l.status === 'repay' && !isFederal(l)).map(l => ({ yearly: l.payment * 12, years: Math.ceil(l.monthsLeft / 12) }))
  let [bank, held, locked] = [cash, stocks + now, later]
  let years = 0
  for (; years < rules.most; years++) {
    const age = life.age + years
    if (age >= free60 && locked > 0) { held += locked; locked = 0 }
    let need = gap - sum(debts.filter(d => d.years <= years).map(d => d.yearly)) - (age >= claim ? benefit : 0)
    if (need <= 0 && locked <= 0 && age >= claim) { years = rules.most; break }
    need = Math.max(0, need)
    const fromBank = Math.min(bank, need)
    bank -= fromBank
    need -= fromBank
    if (need > held + 1) break
    held = (held - need) * (1 + rules.growth)
    locked *= 1 + rules.growth
  }
  const enough = years >= rules.most || life.age + years >= rules.old
  const level: AffordLevel = enough ? 'calm' : years < rules.soon ? 'soon' : 'some'
  return { ...out, level, years: years >= rules.most ? null : years, age: years >= rules.most ? null : life.age + years }
}

const span = (n: number) => `${n} year${n === 1 ? '' : 's'}`
const near = (n: number) => money(Math.round(n / (n > 20000 ? 1000 : 100)) * (n > 20000 ? 1000 : 100))
/** The biggest thing on the list that a person could change. */
const biggest = (b: Budget) => ([['Housing', b.housing], ['Living costs', b.living], ['Cars', b.cars], ['Debt payments', b.debts]] as const).reduce((x, y) => (y[1] > x[1] ? y : x))

export interface Advice { level: Exclude<AffordLevel, 'fine'>; head: string; text: string; fix?: string }
/** The honest version in words, or null when there is nothing to say. deal means it is about something you have not bought yet. */
export function advice(life: Life, a: Afford, b: Budget, o: { deal?: boolean; frugal?: number } = {}): Advice | null {
  if (a.level === 'fine') return null
  const head = `${o.deal ? 'This costs' : 'You spend'} ${near(a.gap)} a year more than you make.`
  const rules = A(life)
  const text = a.level === 'calm' ? `Your savings cover that for ${a.years === null || a.years >= rules.most ? `${rules.most}+` : a.years} years.`
    : a.years ? `Your savings cover that for about ${span(a.years)}, until you are ${a.age}.${a.later > a.gap && life.age < TAXES.retirement.penaltyFreeAge ? ` That includes the retirement money that opens up at ${TAXES.retirement.penaltyFreeAge}.` : ''}`
    : a.reach > a.gap * 0.1 ? 'What you can reach would not last a full year.' : 'There is nothing saved to cover it, so it would go on a card.'
  if (a.level === 'calm') return { level: 'calm', head, text }
  const locked = a.home + a.firm > a.gap * 3 ? ` You are worth more than that on paper, but ${a.firm > a.home ? 'a business' : 'a house'} only pays bills once you sell it or borrow against it.` : ''
  const [name, size] = biggest(b)
  const fix = o.frugal !== undefined && o.frugal >= 0 ? `Living frugally would fix it, with ${near(o.frugal)} a year left over.`
    : `Bringing in ${near(a.gap)} more a year would fix it, or spending that much less. ${name === 'Cars' ? 'Cars are' : name === 'Debt payments' ? 'Debt payments are' : name === 'Living costs' ? 'Living costs are' : 'Housing is'} the biggest piece, at ${near(size)}.`
  return { level: a.level, head, text: text + locked, fix: `${o.frugal !== undefined && o.frugal < 0 ? 'Living frugally helps, but not enough. ' : ''}${fix}` }
}
