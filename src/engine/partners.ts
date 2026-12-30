// Owning it with somebody, putting your own money in, and what a decision does to a normal year. Nothing in here changes a life.
import { CONTACTS, PARTNERS as P, PEOPLE, careerById } from './data'
import { formOf, allFirms, firmLoad, firmOf, loanOf, mineOf, openCost, rushOdds, salesOf, splitOf, takeOf, valueOf, wholeOf } from './firms'
import { fitFor } from './crew'
import { effortOptions } from './systems/career'
import { atLeast, judge, must, whole, type Standing } from './req'
import { hash, Rng } from './rng'
import { savedBy } from './systems/contacts'
import { riskOf } from './systems/firm'
import { worthOf } from './systems/worth'
import type { Firm, FirmBook, FirmParts, Life, Owner, Pronoun } from './types'
import { clamp, money, round } from './util'

export type Want = keyof typeof P.wants
export type Terms = 'fair' | 'slow' | 'shake'
export type Spend = keyof typeof P.spend
export interface Mate { id: string; name: string; pronoun: Pronoun; age: number; from: NonNullable<Owner['from']>; rel: number; saved: number; works: boolean; lift: number; want: Want; job: string }
const pct = (n: number) => `${Math.round(n * 100)}%`
const wants = Object.keys(P.wants) as Want[]
const wantOf = (id: string): Want => wants[hash(`want|${id}`) % wants.length]

const field = (f: Firm, careerId: string | undefined) => !!careerId && careerById(careerId).group === careerById(f.careerId).group
/** People you do not know who put money into businesses. A new pair every few years. */
function investors(life: Life, f: Firm): Mate[] {
  const I = P.investor
  return Array.from({ length: I.count }, (_, i) => {
    const key = `inv:${f.id}:${Math.floor(life.turn / 3)}:${i}`
    const rng = new Rng(hash(`${life.seed}|${key}`))
    const pronoun = rng.pick(['she', 'he'] as const)
    const name = `${rng.pick(PEOPLE.first[pronoun])} ${rng.pick(PEOPLE.last)}`
    const saved = round(Math.min(I.saved[1], Math.max(I.saved[0], wholeOf(f, life.career.perf) * I.size * rng.range(0.15, 0.5))), 1000)
    return { id: key, name, pronoun, age: rng.int(I.ages[0], I.ages[1]), from: 'investor' as const, rel: P.mood.start, saved, works: false, lift: 0, want: rng.pick(['grow', 'money'] as const), job: P.how.investor }
  }).filter(m => !f.owners?.some(o => o.name === m.name))
}
/** Everybody who could own part of this one, closest first and strangers with money last. */
export function mates(life: Life, f: Firm): Mate[] {
  const taken = new Set(allFirms(life).flatMap(o => (o.job.firm!.owners ?? []).map(x => x.id)))
  const near = life.people.filter(p => p.alive && p.age >= 21 && p.rel >= P.close && !taken.has(p.id) && !p.kid?.firm?.owns && p.role !== 'spouse').map((p): Mate => {
    const same = field(f, p.work?.careerId)
    return { id: p.id, name: p.name, pronoun: p.pronoun, age: p.age, from: p.role === 'friend' ? (p.note && /school|college|class/i.test(p.note) ? 'classmate' : 'friend') : 'family', rel: p.rel, saved: worthOf(p).saved, works: !p.kid?.firm, lift: same ? P.lift.same : P.lift.other, want: wantOf(p.id), job: p.work?.title ?? '' }
  })
  const work = life.contacts.filter(c => c.rel >= P.close && !taken.has(c.id)).map((c): Mate => ({ id: c.id, name: c.name, pronoun: c.pronoun, age: c.age, from: 'coworker', rel: c.rel, saved: savedBy(c), works: true, lift: fitFor(f, c).rung !== null ? P.lift.same : P.lift.other, want: wantOf(c.id), job: c.title }))
  return [...[...near, ...work].sort((a, b) => b.rel - a.rel).slice(0, 14), ...(f.years >= P.investor.years && f.rep >= P.investor.rep ? investors(life, f) : [])]
}
export const knowOf = (m: Mate) => (m.from === 'investor' ? P.know.investor : m.rel >= 80 ? P.know.close : m.rel >= 58 ? P.know.fine : P.know.thin)
/** What a part of it costs somebody coming in. The money goes into the business, so their part counts it. */
export const matePrice = (life: Life, f: Firm, share: number) => round(wholeOf(f, life.career.perf) * mineOf(f) * share, 500)
export function mateStanding(life: Life, f: Firm, m: Mate | undefined, share: number): Standing {
  const form = formOf(f)
  return judge([
    ...(m ? [] : [must('Somebody to ask', false, 'Nobody')]),
    atLeast('Years open', 1, f.years, 0, whole, 'Nobody can say what it is worth yet.'),
    must('A type that takes owners', !(m?.from === 'investor' && form.id === 'gp'), form.name, 'An investor will not sign for the debts of a partnership.'),
    ...(m && m.from !== 'investor' ? [atLeast('How close you are', CONTACTS.recruit.rel, m.rel, 0, whole)] : []),
    atLeast('What they have saved', matePrice(life, f, share), m?.saved ?? 0, 0, money),
    must('Room for another owner', (f.owners?.length ?? 0) < P.most && mineOf(f) * (1 - share) >= P.least, `You own ${pct(mineOf(f))}`),
  ])
}
/** What a partner who works in it adds to profit. */
export const liftOf = (f: Firm) => (f.owners ?? []).reduce((n, o) => n + (o.lift ?? 0), 0)
export const termsOf = (o: Owner) => P.terms.find(t => t.id === (o.out ?? 'fair'))!
/** What it takes to buy somebody out, on what you agreed when they came in. */
export function outPrice(life: Life, f: Firm, o: Owner) {
  const t = termsOf(o)
  const price = round(wholeOf(f, life.career.perf) * o.share * t.price, 500)
  return { price, down: round(price * t.down, 500) }
}

// ---- Your own money ----
export function spendMost(life: Life, f: Firm, how: Spend): number {
  const cash = Math.max(0, Math.floor(life.money.cash))
  if (how === 'save') return cash
  if (how === 'loan') return Math.min(cash, Math.ceil(loanOf(life, f)?.balance ?? 0))
  const cap = how === 'fix' ? openCost(f, 1) * f.places * P.spend.fix.most : salesOf(f) * P.spend.name.most
  return Math.min(round(cash / putShare(f, how), 1), round(cap, 500))
}
export function spendStanding(life: Life, f: Firm, how: Spend, amount: number): Standing {
  const last = how === 'fix' ? f.put?.fix : how === 'name' ? f.put?.name : undefined
  const every = how === 'fix' ? P.spend.fix.every : P.spend.name.every
  return judge([
    ...(how === 'loan' ? [must('A business loan', !!loanOf(life, f)?.balance, loanOf(life, f)?.balance ? 'Yes' : 'Nothing owed')] : []),
    ...(how === 'fix' || how === 'name' ? [must('Time since the last one', last === undefined || life.turn - last >= every, last === undefined ? 'Never done' : life.turn - last < 1 ? 'This year' : `${life.turn - last} years ago`, undefined, every === 1 ? 'Once a year' : `Every ${every} years`)] : []),
    atLeast('Cash', putPlan(f, how, amount).yours, life.money.cash, 0, money),
  ])
}
const matches = (f: Firm) => (f.owners ?? []).filter(o => (o.mood ?? P.mood.start) >= P.mood.match && o.put > 0)
/** Investors nobody can name pay their part, the way they do for a new place. */
const quiet = (f: Firm) => Math.max(0, 1 - mineOf(f) - (f.owners ?? []).reduce((n, o) => n + o.share, 0))
const putShare = (f: Firm, how: Spend) => (how === 'fix' || how === 'name' ? Math.max(0.05, 1 - quiet(f) - matches(f).reduce((n, o) => n + o.share, 0)) : 1)
/** Who pays what when money goes to work: partners who are happy with you pay their part, and for the rest your part grows. */
export function putPlan(f: Firm, how: Spend, amount: number) {
  const yours = Math.round(amount * putShare(f, how))
  return { yours, theirs: Math.round(amount) - yours, who: how === 'fix' || how === 'name' ? matches(f) : [], extra: how === 'fix' ? Math.max(0, yours - amount * mineOf(f)) : 0 }
}

// ---- A normal year, before and after ----
export interface NormalYear { sales: number; costs: number; profit: number; take: number; risk: number; hours: number; mine: number }
export function yearNow(life: Life): NormalYear | null {
  const f = firmOf(life)
  if (!f) return null
  const s = splitOf(f)
  const newest = f.opened?.turn === life.turn ? Math.min(f.opened.n, f.places - 1) : 0
  const bad = riskOf(life, f) / Math.sqrt(f.places)
  const effort = effortOptions(f.careerId).options.find(o => o.id === life.career.effort)?.hours ?? 0
  return { sales: s.sales, costs: s.sales - s.profit, profit: s.profit, take: takeOf(f), risk: 1 - (1 - bad) * (1 - (newest ? rushOdds(f, newest, f.places - newest) : 0)), hours: Math.max(0, effort + firmLoad(life).hours), mine: mineOf(f) }
}

// ---- What changed this year ----
/** Everything that made up a year, so the next one can be explained. made is all the owners' money. */
export function madeOf(p: FirmParts): number {
  return (p.gross.reduce((n, x) => n * x[1], 1) - p.less.reduce((n, x) => n + x[1], 0)) * p.luck
}
/** The biggest reasons one year paid more or less than the one before. They add up to the difference. */
export function changesOf(a: FirmBook, b: FirmBook): { id: keyof typeof P.why; amount: number }[] {
  if (!a.parts || !b.parts) return []
  const [x, y] = [a.parts, b.parts]
  const [g0, g1] = [x, y].map(p => p.gross.reduce((n, q) => n * q[1], 1))
  const net = (p: FirmParts, g: number) => g - p.less.reduce((n, q) => n + q[1], 0)
  const mid = (x.luck + y.luck) / 2
  const all = Math.log(g1 / g0)
  const out: { id: string; amount: number }[] = [{ id: 'luck', amount: (y.luck - x.luck) * (net(x, g0) + net(y, g1)) / 2 }]
  // A product splits evenly by how much each part of it grew
  const per = Math.abs(all) > 1e-9 ? (g1 - g0) / all : g0
  y.gross.forEach(([id, n], i) => out.push({ id, amount: Math.log(n / x.gross[i][1]) * per * mid }))
  y.less.forEach(([id, n], i) => out.push({ id, amount: -(n - x.less[i][1]) * mid }))
  return out.map(o => ({ id: o.id as keyof typeof P.why, amount: Math.round(o.amount) })).filter(o => Math.abs(o.amount) >= 100).sort((p, q) => Math.abs(q.amount) - Math.abs(p.amount))
}
export const valueNow = (life: Life, f: Firm) => clamp(valueOf(f, life.career.perf), 0, Infinity)
