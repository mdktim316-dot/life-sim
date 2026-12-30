// The books of a business you own: one plain view of the year, and the three statements an accountant would hand you. Changes nothing.
import { FIRMS } from './data'
import type { Firm, FirmBook, Life } from './types'
import { FIRM_LOAN, gearOf, mineOf, splitOf, stockOf } from './firms'
import { budget } from './systems/budget'
import { sum } from './util'

/** One line of a statement. total marks the lines that add up the ones above. */
export interface BookLine { id: string; amount: number; total?: boolean }
const line = (id: string, amount: number, total = false): BookLine => ({ id, amount: Math.round(amount), ...(total ? { total: true } : {}) })
/** Lines with nothing in them only get in the way. */
const seen = (list: BookLine[]) => list.filter(l => l.total || l.amount !== 0)

/** Profit before anybody is paid out, interest or wear: what the year brought in, less what it cost to run. */
export const madeIn = (b: FirmBook) => b.sales - b.goods - b.wages - b.other - b.boss - b.habits
export const netOf = (b: FirmBook) => madeIn(b) - b.bill - b.wear - b.lost - b.interest - b.tax
/** What went home to you, after everything else the cash did. */
export const drewIn = (b: FirmBook) => netOf(b) + b.wear + b.lost + b.borrowed + b.putIn - b.built - b.principal - b.others - (b.cash - b.was)

export function incomeStatement(b: FirmBook): BookLine[] {
  const gross = b.sales - b.goods
  const operating = madeIn(b) - b.bill - b.wear - b.lost
  return seen([
    line('sales', b.sales), line('goods', -b.goods), line('gross', gross, true),
    line('wages', -b.wages), line('boss', -b.boss), line('other', -b.other), line('habits', -b.habits), line('bill', -b.bill), line('wear', -b.wear), line('lost', -b.lost),
    line('operating', operating, true), line('interest', -b.interest), line('tax', -b.tax), line('net', netOf(b), true),
  ])
}
export function balanceSheet(b: FirmBook): BookLine[] {
  const assets = b.cash + b.stock + b.gear
  return seen([line('cash', b.cash), line('stock', b.stock), line('gear', b.gear), line('assets', assets, true), line('loan', b.loan), line('equity', assets - b.loan), line('both', assets, true)])
}
export function cashFlow(b: FirmBook): BookLine[] {
  const running = netOf(b) + b.wear + b.lost
  const drew = drewIn(b)
  return seen([
    line('net', netOf(b)), line('wearBack', b.wear), line('lostBack', b.lost), line('running', running, true),
    line('built', -b.built), line('borrowed', b.borrowed), line('principal', -b.principal), line('putIn', b.putIn), line('others', -b.others),
    drew >= 0 ? line('drew', -drew) : line('covered', -drew),
    line('change', b.cash - b.was, true), line('start', b.was), line('end', b.cash, true),
  ])
}
/** What your own taxes take out of a dollar of profit you bring home, as an average over everything you make. */
export function homeRate(life: Life): number {
  const b = budget(life)
  const all = sum(b.income.map(l => l[1]))
  return all > 0 ? Math.min(0.6, Math.max(0, b.taxes / all)) : 0
}
/** Sales, minus costs, minus staff, minus loans, and then where the profit goes. */
export function simpleYear(life: Life, f: Firm, b: FirmBook): BookLine[] {
  const costs = b.goods + b.other + b.habits + b.bill
  const staff = b.wages + b.boss
  const loans = b.interest + b.principal
  const profit = b.sales - costs - staff - loans
  const partners = madeIn(b) * (1 - mineOf(f))
  const stays = b.tax / FIRMS.taxes.rate
  const home = profit - partners - stays
  const tax = Math.max(0, (home + loans) * homeRate(life))
  return seen([
    line('sales', b.sales), line('costs', -costs), line('staff', -staff), line('loans', -loans), line('profit', profit, true),
    line('partners', -partners), line('inside', -stays), line('yourTax', -tax), line('keep', profit - Math.round(partners) - Math.round(stays) - Math.round(tax), true),
  ])
}
/** A normal year, for a business too new to have one in the books. */
export function normalBook(life: Life, f: Firm): FirmBook {
  const s = splitOf(f)
  const { profit: _, ...rest } = s
  const loan = life.money.loans.find(l => l.name === FIRM_LOAN)
  const interest = loan ? Math.round(loan.balance * loan.rate) : 0
  const kept = Math.round(s.profit * mineOf(f) * FIRMS.keep.find(k => k.id === f.keep)!.share)
  const tax = Math.round(kept * FIRMS.taxes.rate)
  const gear = gearOf(f)
  const owed = Math.round(loan?.balance ?? 0)
  const principal = loan ? Math.round(Math.min(owed, Math.max(0, loan.payment * 12 - interest))) : 0
  return {
    age: life.age, places: f.places, ...rest, bill: 0, wear: Math.round(gear * FIRMS.taxes.wear), lost: 0, interest, tax, built: 0, borrowed: 0, principal, putIn: 0, others: Math.round(s.profit * (1 - mineOf(f))),
    was: f.fund, cash: f.fund + kept - tax, stock: stockOf(f), gear: gear - Math.round(gear * FIRMS.taxes.wear), loan: owed - principal,
  }
}
/** Cents of every dollar, and how the debt compares. The three numbers a bank looks at first. */
export function ratios(b: FirmBook) {
  const s = Math.max(1, b.sales)
  return { gross: (b.sales - b.goods) / s, net: netOf(b) / s, cover: b.interest + b.principal > 0 ? madeIn(b) / (b.interest + b.principal) : null }
}
