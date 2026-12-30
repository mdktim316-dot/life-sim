// The year ahead from today's settings: what comes in, what is already spoken for, and what is free.
// Every screen that shows free cash asks here, and moneyYear runs on the same flows.
import { homeOf, kinCut, payOut } from '../firms'
import type { Life } from '../types'
import { balance, cityById } from '../data'
import { sum } from '../util'
import { carBill, inStorage } from './cars'
import { effortOf } from './career'
import { partPay } from './hiring'
import { homesCost, rentIncome } from './homes'
import { flows, rentCost, spread } from './money'
import { habitGoal } from './purse'

export type Line = [label: string, amount: number]
export interface Budget {
  /** Everything coming in, before tax */
  income: Line[]
  taxes: number; housing: number; living: number; cars: number; kids: number; school: number; debts: number; saving: number
  /** What is behind each number */
  parts: { name: string; lines: Line[] }[]
  /** What lands in the bank if nothing goes wrong */
  free: number
  /** Your own income. Saving rates are a share of this */
  base: number
  /** What has to be paid whatever happens, for sizing a cushion */
  bills: number
}
/** Your money is your own once you are grown, or as soon as you leave school for work. */
export const ownsBudget = (life: Life) => life.age >= 18 || !!life.career.job || !!life.edu.current || life.edu.level === 'ged'

/** Getting around for a year: every car, or buses and rides without one. Repairs come on top. */
export function carsPlan(life: Life) {
  const t = balance(life).transit
  if (!life.garage.length) return { insurance: 0, fuel: 0, upkeep: 0, storage: 0, rides: life.edu.current ? 0 : cityById(life.city).transit ? t.cityCost : t.noCarCost }
  const each = life.garage.map((c, i) => carBill(life, c, i === 0))
  return { insurance: sum(each.map(c => c.insurance)), fuel: sum(each.map(c => c.fuel)), upkeep: sum(each.map(c => c.upkeep)), storage: inStorage(life) * balance(life).carLife.storage, rides: 0 }
}

export function budget(life: Life): Budget {
  const m = life.money
  const now = life.edu.current
  const job = life.career.job
  const side = partPay(life) * (now?.level === 'professional' ? 0.6 : 1)
  const car = carsPlan(life)
  const homes = homesCost(life)
  const paid = job?.firm ? payOut(job.firm, Math.round(job.pay * (1 + (effortOf(life)?.pay ?? 0)))) : null
  const wage = paid ? paid.salary : job ? job.pay * (1 + (effortOf(life)?.pay ?? 0)) : 0
  const salary = paid ? paid.salary + paid.dist + paid.div : wage
  const outs = life.firms.map(o => payOut(o.job.firm!))
  const own = life.firms.map(o => [`From ${o.job.employer}`, homeOf(o.job.firm!)] as Line)
  const more = sum(own.map(l => l[1]))
  const f = flows(life, { salary: now ? 0 : wage, bonus: 0, other: (now ? 0 : side + salary - wage) + kinCut(life) + more, side: sum(outs.map(o => o.salary)), div: (now ? 0 : paid?.div ?? 0) + sum(outs.map(o => o.div)) }, !!now, sum(Object.values(car)), { cost: homes, rent: rentIncome(life) })
  // School: work pays what it can, then savings and loans cover the rest
  const share = now ? Math.max(0, now.yearlyCost - now.familyShare) : 0
  const gap = Math.max(0, share - side * 0.9)
  const spare = now ? Math.max(0, side * 0.9 - share) : 0
  const available = f.gross - f.k401 - f.fedTax - f.payroll - f.stTax - f.housing - f.living - f.health - f.cars - f.kids.total - f.debtDue
  const s = spread(life, f, Math.max(0, available))
  const left = available >= 0 ? s.rest : available
  const slips = s.leak + spare * 0.4
  const mortgage = sum(m.loans.filter(l => l.kind === 'home' && l.status === 'repay').map(l => Math.min(l.payment * 12, l.balance * (1 + l.rate))))
  const rent = now ? 0 : rentCost(life)
  const income: Line[] = [
    [job && !now ? 'Your pay' : 'Part-time pay', now ? side : salary || side], ...(salary && side && !now ? [['Part-time pay', side] as Line] : []),
    [f.spouse ? `${f.spouse.name.split(' ')[0]}'s pay` : '', f.matePay], ...own, ['From the family business', kinCut(life)], ['Rent you collect', rentIncome(life)], ['Social Security', f.benefit], ['Pension', f.pension],
  ]
  // In school your family may carry part of the car
  const mine = f.cars / Math.max(1, sum(Object.values(car)))
  const parts: Budget['parts'] = [
    { name: 'Taxes', lines: [['Federal income tax', f.fedTax], ['Social Security and Medicare', f.payroll], ['State tax', f.stTax - f.ctTax], ['City tax', f.ctTax], ['Taken out of your check', now ? side * 0.1 : 0]] },
    { name: 'Housing', lines: [['Rent', rent], ['Mortgage', mortgage], ['Property tax, insurance, upkeep', homes]] },
    { name: 'Living costs', lines: [[now ? 'On top of room and board' : 'Food, fun and everything else', f.living - f.habit - m.kin], ['The good life', f.habit], ['Family you help', m.kin], ['Health insurance', f.health], ['Impulse buys', slips]] },
    { name: 'Cars', lines: [['Insurance', car.insurance * mine], ['Gas', car.fuel * mine], ['Upkeep', car.upkeep * mine], ['Storage', car.storage * mine], ['Buses and rides', car.rides * mine]] },
    { name: 'Kids and support', lines: [['Home, food and activities', f.kids.home], ['Child care', f.kids.care], ['Their school', f.kids.school], ['Child support', f.kids.support], ['Alimony', f.kids.alimony]] },
    { name: 'School', lines: [['Your share of the cost', share], ['From savings or loans', -gap]] },
    { name: 'Debt payments', lines: [['Student loans', f.bill.yearly], ['Other loans', f.debtDue - f.bill.yearly - f.cardMin - mortgage], ['Credit card', f.cardMin + s.cardPaid]] },
    { name: 'Savings set up', lines: [['401(k)', f.k401], ['Roth IRA', s.roth], ['529 plans', s.college], ['Investments', s.brokerage]] },
  ]
  const of = (name: string) => sum(parts.find(p => p.name === name)!.lines.map(l => l[1]))
  const out = { taxes: of('Taxes'), housing: of('Housing'), living: of('Living costs'), cars: of('Cars'), kids: of('Kids and support'), school: of('School'), debts: of('Debt payments'), saving: of('Savings set up') }
  return {
    income: income.filter((l, i) => i === 0 || Math.abs(l[1]) >= 1), ...out, parts: parts.map(p => ({ ...p, lines: p.lines.filter(l => Math.abs(l[1]) >= 1) })).filter(p => p.lines.length),
    free: Math.round(now ? left + spare * 0.6 : left), base: f.gross - f.matePay,
    bills: Math.max(0, out.housing + out.living - slips + out.cars + Math.max(0, out.kids) + out.debts - s.cardPaid),
  }
}
export const freeCash = (life: Life) => budget(life).free

/** Rent, food and fun for a year at each lifestyle, once the good life has caught up with it. */
export const lifestyleCost = (life: Life, value: Life['lifestyle']) => {
  const b = { ...life, lifestyle: value }
  const f = flows(b, { salary: life.career.job?.pay ?? 0, bonus: 0, other: 0 }, !!life.edu.current, 0)
  return Math.round(f.living - f.habit - life.money.kin + habitGoal(b, f.gross) + (life.edu.current ? 0 : rentCost(b)))
}

export type CushionWord = 'none' | 'thin' | 'fine'
/** How long this much cash would carry you with nothing coming in. */
export function cushion(life: Life, cash: number, bills = budget(life).bills): { months: number; word: CushionWord } {
  const c = balance(life).cushion
  const months = bills > 0 ? cash / (bills / 12) : 99
  return { months, word: months < c.none ? 'none' : months < c.thin ? 'thin' : 'fine' }
}
