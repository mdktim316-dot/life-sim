// Private equity: what a deal is worth, who would buy your business, and whether anybody would trust you with a fund. Reads only.
import { EQUITY as E, NAMES, careerById } from './data'
import { allFirms } from './firms'
import { atLeast, judge, must, whole, type Standing } from './req'
import type { FundDeal as Deal, Fund, Life } from './types'
import { clamp, money, sum } from './util'

export const planOf = (d: Deal) => E.plans.find(p => p.id === d.plan)!
/** What the owners would get for it today, once the lenders are paid. */
export const worthOfDeal = (d: Deal) => Math.max(0, Math.round(d.profit * d.times - d.debt))
export const priceOf = (d: Deal) => Math.round(d.equity + d.debt)
export const signOf = (d: Deal) => { const list = E.signs[d.luck > 0.4 ? 'good' : d.luck < -0.4 ? 'bad' : 'fine']; return d.known ? list[Math.abs(Math.round(d.profit)) % list.length] : E.signs.unknown }
/** How many times over the money came back, counting what is still owned. */
export function record(f: Fund) {
  const paid = sum(f.done.map(d => d.paid)) + sum(f.deals.map(d => d.equity))
  const got = sum(f.done.map(d => d.got)) + sum(f.deals.map(worthOfDeal))
  return paid ? got / paid : 1
}
export const fundValue = (f: Fund) => f.left + sum(f.deals.map(worthOfDeal))
/** Your own money inside your own fund. */
export const stakeInFund = (life: Life) => { const f = life.fund; return f?.own && f.total ? Math.round(fundValue(f) * (f.put ?? 0) / f.total) : 0 }
/** Pieces you kept in businesses somebody else runs now. */
export const keptValue = (life: Life) => sum((life.sold ?? []).map(s => (s.share ? Math.round(s.worth! * s.share) : 0)))
export const feeOfFund = (f: Fund) => clamp(Math.round(f.size * E.own.fee * E.own.yours / 1000) * 1000, E.own.pay[0], E.own.pay[1])

const best = (life: Life) => Math.max(0, ...(life.sold ?? []).map(s => s.price))
const seasoned = (life: Life) => { const job = life.career.job; const past = life.career.history.filter(h => h.careerId === 'private_equity'); return sum(past.map(h => h.to - h.from)) + (job?.careerId === 'private_equity' ? job.years : 0) }
/** Earned two ways: years of doing it for somebody else, or a sale big enough that people listen. */
export function fundStanding(life: Life): Standing {
  const O = E.own
  const years = seasoned(life), sale = best(life)
  const earned = years >= O.years || sale >= O.sold
  return judge([
    must('Not running one already', !life.fund?.own, life.fund?.own ? 'You have one' : 'Right'),
    must('A reason to trust you', earned, earned ? (sale >= O.sold ? `You sold a business for ${money(sale)}` : `${years} years in private equity`) : years ? `${years} years in private equity` : 'Nothing yet', undefined, `${O.years} years in private equity, or a business sold for ${money(O.sold)}`),
    atLeast('Reputation', O.rep, life.stats.reputation, 0, whole),
    atLeast('Your own money in it', Math.round(firstSize(life) * O.put), life.money.cash, 0, money, 'People want to see yours next to theirs.'),
    must('Free to do it', !life.edu.current && !life.career.retired, life.edu.current ? 'In school' : life.career.retired ? 'Retired' : 'Yes'),
  ])
}
export function firstSize(life: Life): number {
  const O = E.own
  return Math.round(clamp(Math.max(best(life) * O.perSale, seasoned(life) * O.perYear), O.first[0], O.first[1]) / 1000000) * 1000000
}
/** The next fund, from how the last deals went. 0 means nobody signs. */
export function nextSize(f: Fund): number {
  const r = record(f)
  const row = E.own.grade.find(g => r >= g[0])
  return row ? Math.round((f.size * row[1]) / 1000000) * 1000000 : 0
}
export function raiseStanding(life: Life): Standing {
  const f = life.fund
  if (!f?.own) return judge([must('A firm of your own', false, 'Not yet')])
  const next = nextSize(f)
  return judge([
    must('Most of the last one spent', f.left < f.size * E.own.again, `${Math.round((1 - f.left / f.size) * 100)}% spent`),
    atLeast('Companies sold', 1, f.done.length, 0, whole, 'Paper gains don\'t raise a fund.'),
    must('Time since you last asked', life.turn - (f.asked ?? -99) >= 2, life.turn - (f.asked ?? -99) >= 2 ? 'Long enough' : 'Too soon'),
    atLeast('Your own money in it', Math.round(next * E.own.put), life.money.cash, 0, money),
  ])
}
/** The most a fund puts in one company, and whether there is room for another. */
export const canBuy = (f: Fund, d: Deal) => d.equity <= f.left && f.deals.length < E.own.deals

/** Real buyers, starting with ones your life already touched. */
export function peFirms(life: Life): { name: string; tie?: string }[] {
  const all = NAMES.employers.private_equity as string[]
  const row = (name: string) => {
    if (life.career.history.some(h => h.employer === name)) return { name, tie: E.tie.you }
    const c = life.contacts.find(x => x.at === name)
    return c ? { name, tie: E.tie.them.replace('{name}', c.name) } : { name }
  }
  const turn = (life.seed + life.turn) % all.length
  return [...all.slice(turn), ...all.slice(0, turn)].map(row).sort((a, b) => Number(!!b.tie) - Number(!!a.tie))
}
export const kindName = (careerId: string) => careerById(careerId).name.replace(/^Your own (.)/, (_, c: string) => c.toUpperCase())
export const underNew = (life: Life) => allFirms(life).filter(o => o.job.firm!.pe)
