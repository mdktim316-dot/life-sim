// The books of a business you own: one plain view of the year, and the three statements an accountant would hand you. Changes nothing.
import { FIRMS } from './data'
import type { Firm, FirmBook, Life } from './types'
import { allFirms, gearOf, loanOf, mineOf, payOut, splitOf, stockOf } from './firms'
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
export const drewIn = (b: FirmBook) => netOf(b) + b.wear + b.lost + b.borrowed + b.putIn - b.built - b.principal - b.others + (b.moved ?? 0) - (b.cash - b.was)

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
    line('built', -b.built), line('borrowed', b.borrowed), line('principal', -b.principal), line('putIn', b.putIn), line('others', -b.others), line('moved', b.moved ?? 0),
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
export function simpleYear(life: Life, f: Firm | null, b: FirmBook): BookLine[] {
  const costs = b.goods + b.other + b.habits + b.bill
  const staff = b.wages + b.boss
  const loans = b.interest + b.principal
  const profit = b.sales - costs - staff - loans
  const partners = f ? madeIn(b) * (1 - mineOf(f)) : b.others
  const stays = b.kept ?? b.tax / FIRMS.taxes.rate
  const corp = b.corp ?? 0
  const home = profit - partners - stays - corp
  const tax = Math.max(0, (home + loans) * homeRate(life))
  return seen([
    line('sales', b.sales), line('costs', -costs), line('staff', -staff), line('loans', -loans), line('profit', profit, true),
    line('partners', -partners), line('corpTax', -corp), line('inside', -stays), line('yourTax', -tax), line('keep', profit - Math.round(partners) - Math.round(stays) - Math.round(corp) - Math.round(tax), true),
  ])
}
/** A normal year, for a business too new to have one in the books. */
export function normalBook(life: Life, f: Firm): FirmBook {
  const s = splitOf(f)
  const { profit: _, ...rest } = s
  const loan = loanOf(life, f)
  const interest = loan ? Math.round(loan.balance * loan.rate) : 0
  const { kept, tax, corp, stay } = payOut(f, Math.round(s.profit * mineOf(f)))
  const gear = gearOf(f)
  const owed = Math.round(loan?.balance ?? 0)
  const principal = loan ? Math.round(Math.min(owed, Math.max(0, loan.payment * 12 - interest))) : 0
  return {
    age: life.age, places: f.places, ...rest, bill: 0, wear: Math.round(gear * FIRMS.taxes.wear), lost: 0, interest, tax, built: 0, borrowed: 0, principal, putIn: 0, others: Math.round(s.profit * (1 - mineOf(f))),
    was: f.fund, cash: f.fund + stay, kept, ...(corp ? { corp } : {}), stock: stockOf(f), gear: gear - Math.round(gear * FIRMS.taxes.wear), loan: owed - principal,
  }
}
/** Cents of every dollar, and how the debt compares. The three numbers a bank looks at first. */
export function ratios(b: FirmBook) {
  const s = Math.max(1, b.sales)
  return { gross: (b.sales - b.goods) / s, net: netOf(b) / s, cover: b.interest + b.principal > 0 ? madeIn(b) / (b.interest + b.principal) : null }
}

const NOTHING: FirmBook = { age: 0, places: 0, sales: 0, goods: 0, wages: 0, other: 0, boss: 0, habits: 0, bill: 0, wear: 0, lost: 0, interest: 0, tax: 0, built: 0, borrowed: 0, principal: 0, putIn: 0, others: 0, was: 0, cash: 0, stock: 0, gear: 0, loan: 0, moved: 0, kept: 0, corp: 0 }
/** Every business and the parent company as one set of books, a finished year at a time. Money sent from one to another is plus in one and minus in the other, so it takes itself out. */
export function combined(life: Life): { book: FirmBook; rows: { name: string; book: FirmBook }[] }[] {
  const h = life.holding
  if (!h) return []
  const all = [...allFirms(life).map(o => ({ name: o.job.firm!.name, books: o.job.firm!.books ?? [] })), ...(h.gone ?? [])]
  return h.books.map(y => {
    const rows = all.flatMap(o => { const book = o.books.find(b => b.age === y.age); return book ? [{ name: o.name, book }] : [] })
    const book = { ...NOTHING, other: y.fee, was: y.was, cash: y.cash, moved: y.moved, putIn: y.putIn }
    for (const r of rows) for (const k of Object.keys(NOTHING) as (keyof Omit<FirmBook, 'parts'>)[]) book[k] = (book[k] ?? 0) + (r.book[k] ?? 0)
    return { book: { ...book, age: y.age }, rows }
  })
}
