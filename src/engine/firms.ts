// The math of a business you own: what it sells, what is left for you, and what it takes to make it bigger. Changes nothing.
import { BUSINESS, FIRMS, LICENSES, LOANS, careerById, type CareerDef, type FirmKind } from './data'
import type { Firm, Life, Person, PersonWork } from './types'
import { atLeast, judge, must, whole, type Need, type Standing } from './req'
import { condNeeds } from './standing'
import { monthlyPayment } from './systems/loans'
import { clamp, money, round } from './util'

export const FIRM_LOAN = 'Business loan'
export const kindOf = (careerId: string): FirmKind => FIRMS.kinds[careerId]
export const firmOf = (life: Life): Firm | null => life.career.job?.firm ?? null
export const bossOf = (f: Firm) => FIRMS.bosses.find(b => b.id === f.boss)!
export const staffing = (f: Firm) => FIRMS.staff.find(s => s.id === f.staff)!
export const keeping = (f: Firm) => FIRMS.keep.find(k => k.id === f.keep)!

/** How many normal places' worth of customers this many places bring, and how much of the profit reaches you. */
const reach = (kind: FirmKind, n: number) => 1 + Math.pow(Math.max(0, n - 1), kind.bend ?? FIRMS.bend)
export const scaleOf = (kind: FirmKind, n: number) => 1 + kind.extra * (reach(kind, n) - 1)
const buzz = (rep: number) => FIRMS.rep.low + rep / FIRMS.rep.per
/** What the business makes in a normal year before whoever runs it is paid. */
const profitOf = (f: Firm) => f.base * scaleOf(kindOf(f.careerId), f.places) * buzz(f.rep) * staffing(f).take
export const bossCost = (f: Firm, boss = bossOf(f)) => (boss.id === 'you' ? 0 : Math.max(boss.least, profitOf(f) * boss.share))
/** Your take-home in a normal year. */
export const takeOf = (f: Firm) => Math.round(Math.max(1000, profitOf(f) - bossCost(f)))
/** What customers pay in a normal year. A better run place sells more. */
export function salesOf(f: Firm): number {
  const middle = careerById(f.careerId).levels[0].pay[1]
  return round(kindOf(f.careerId).sales * reach(kindOf(f.careerId), f.places) * buzz(f.rep) * Math.sqrt(f.base / middle), 1000)
}
export const teamOf = (f: Firm) => Math.max(1, Math.round(kindOf(f.careerId).staff * f.places * staffing(f).people)) + bossOf(f).people
export const placesWord = (f: Pick<Firm, 'careerId' | 'places'>, n = f.places) => `${n} ${n === 1 ? kindOf(f.careerId).place : kindOf(f.careerId).places}`

/** Titles come with size. The last ones are for a business the whole country knows. */
const steps = (def: CareerDef) => (kindOf(def.id).at ?? FIRMS.at).slice(0, def.levels.length)
export const levelFor = (def: CareerDef, places: number) => Math.max(0, steps(def).filter(n => places >= n).length - 1)
export const placesFor = (def: CareerDef, level: number) => steps(def)[level]
export const titleFor = (def: CareerDef, places: number) => (places >= FIRMS.national ? kindOf(def.id).national : def.levels[levelFor(def, places)].title)
/** What each step on the ladder pays, from the first one and the size it takes. */
export function firmPay(def: CareerDef, level: number): [number, number, number] {
  return level ? firmPayAt(def, placesFor(def, level)) : def.levels[0].pay
}
export function firmPayAt(def: CareerDef, places: number): [number, number, number] {
  const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= places)!
  const up = scaleOf(kindOf(def.id), places) * (1 - boss.share)
  return def.levels[0].pay.map(p => round(p * up, 1000)) as [number, number, number]
}

/** A business we only know the title and pay of: one from an old save, or one a grown child already had. */
export function firmFrom(careerId: string, level: number, name: string, pay: number, years: number): Firm {
  const def = careerById(careerId)
  const places = placesFor(def, Math.min(level, def.levels.length - 1))
  const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= places)!.id
  const f: Firm = { careerId, name, places, years, base: pay, first: pay, rep: 50, staff: 'right', boss, keep: 'home', fund: 0, top: 0, most: places }
  // Whoever runs it has a lowest price, so it takes a few tries to land on the same pay
  for (let i = 0; i < 12; i++) f.base = Math.max(1000, f.base * (pay / takeOf(f)))
  f.base = f.first = Math.round(f.base)
  f.top = salesOf(f)
  return f
}
/** What a buyer would pay. A new one is worth little until it has a few years behind it. */
export function valueOf(f: Firm, perf: number): number {
  const def = careerById(f.careerId)
  const times = (def.levels[levelFor(def, f.places)].sale ?? def.sale ?? 0) * (1 + FIRMS.sale.size * Math.log10(f.places))
  const running = takeOf(f) * times * clamp(perf / 70, 0.5, 1.2) * Math.min(1, f.years / 3)
  const gear = (f.places - 1) * kindOf(f.careerId).cost * FIRMS.sale.gear
  return round(Math.max(running, gear) + f.fund, 100)
}

// ---- Getting bigger ----
export type FirmPay = 'cash' | 'loan'
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
/** Years until the newest place has settled in and you can open another. */
export function settleLeft(life: Life): number {
  const f = firmOf(life)
  return f?.opened && !f.hot && f.opened.turn !== life.turn ? Math.max(0, f.opened.turn + bossOf(f).settle + (kindOf(f.careerId).settle ?? 0) - life.turn) : 0
}
/** How many more places you can open this year. */
export function paceLeft(life: Life): number {
  const f = firmOf(life)
  if (!f || settleLeft(life)) return 0
  const pace = kindOf(f.careerId).pace ?? FIRMS.open.pace
  const before = f.places - (f.opened?.turn === life.turn ? f.opened.n : 0)
  return Math.max(0, Math.max(1, Math.floor(pace * Math.pow(before, FIRMS.open.power) * (f.hot ? FIRMS.hot.pace : 1))) - (f.opened?.turn === life.turn ? f.opened.n : 0))
}
export const openCost = (f: Firm, n: number) => kindOf(f.careerId).cost * n
export const downOf = (f: Firm, n: number, pay: FirmPay) => (pay === 'cash' ? openCost(f, n) : Math.round(openCost(f, n) * FIRMS.open.down))
/** Yearly payments on the business loan, with this much more borrowed and the clock started over. */
export function firmLoanYear(life: Life, more = 0): number {
  const now = life.money.loans.find(l => l.name === FIRM_LOAN)
  if (!more) return (now?.payment ?? 0) * 12
  return monthlyPayment((now?.balance ?? 0) + more, LOANS.practice.rate, BUSINESS.loanYears * 12) * 12
}
/** Payments for a year on a business loan of this size. */
export const firmLoanCost = (amount: number) => monthlyPayment(amount, LOANS.practice.rate, BUSINESS.loanYears * 12) * 12
/** What it takes to open n more. Everything on the list is something you can do something about. */
export function openStanding(life: Life, n: number, pay: FirmPay): Standing {
  const f = firmOf(life)!
  const def = careerById(f.careerId)
  const o = FIRMS.open
  const level = levelFor(def, f.places)
  const next = levelFor(def, f.places + n)
  const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= f.places + n)!
  const mine = bossOf(f)
  const down = downOf(f, n, pay)
  const loan = openCost(f, n) - down
  const needs: Need[] = []
  if (f.places === 1) needs.push(atLeast('Years open', o.wait, f.years, 0, whole, 'One place has to work before two can.'))
  needs.push(atLeast('Word of mouth', FIRMS.rep.need, f.rep, 0, whole, 'More people, better people and a slower pace raise it.'))
  needs.push(atLeast('Performance', def.levels[level].ready ?? 60, life.career.perf, 0, whole, 'Work Harder raises it every year.'))
  if (mine.limit !== null && mine.limit < f.places + n) needs.push(must('Who runs it', false, mine.name, `Past ${mine.limit}, somebody else has to run the day to day.`, boss.need))
  for (let l = level + 1; l <= next; l++) for (const need of condNeeds(life, def.levels[l].needs ?? {})) if (!needs.some(x => x.label === need.label && x.need === need.need)) needs.push({ ...need, close: false })
  needs.push(atLeast(pay === 'cash' ? 'The money' : 'Your part of the money', down, f.fund + life.money.cash, 0, money, f.fund ? `${money(f.fund)} of it is in the business already.` : 'Your cash, or what you saved in the business.'))
  if (loan > 0) {
    needs.push(atLeast('Credit score', o.credit, life.credit, 0, whole, 'Paying everything on time raises it.'))
    const room = firmLoanYear(life, loan) * o.cover
    needs.push(atLeast('A normal year, for the bank', room, takeOf(f), 0, money, `They want it to cover the payments ${o.cover} times over.`))
  }
  return judge(needs)
}
/** Hiring someone to run it has to leave you something. */
export function bossStanding(life: Life, id: Firm['boss']): Standing {
  const f = firmOf(life)!
  const boss = FIRMS.bosses.find(b => b.id === id)!
  const left = takeOf({ ...f, boss: id })
  const needs: Need[] = []
  if (boss.limit !== null && boss.limit < f.places) needs.push(must('Size', false, placesWord(f), 'Too big for that now.', `${boss.limit} or fewer`))
  if (id !== 'you') needs.push(atLeast('Left for you in a normal year', FIRMS.keepLeast.amount, left, 0, money, 'A bigger or better run business can pay for it.'))
  return judge(needs)
}
export const yearsWord = (n: number) => plural(n, 'year')
/** Fewer hours and less on your mind once somebody else opens up in the morning. */
export function firmLoad(life: Life): { hours: number; stress: number } {
  const f = firmOf(life)
  return f ? { hours: bossOf(f).hours, stress: bossOf(f).stress + staffing(f).stress } : { hours: 0, stress: 0 }
}

// ---- Family in the business ----
/** The licenses a job like this one takes, by the level they reached. */
export function licensesFor(careerId: string, level: number): string[] {
  const def = careerById(careerId)
  const first = Math.min(...def.entries.map(e => e.level))
  const doors = def.entries.filter(e => e.level === first)
  const every = level >= first ? (doors[0].when.license ?? []).filter(l => doors.every(d => d.when.license?.includes(l))) : []
  return [...new Set([...every, ...def.levels.slice(0, level + 1).flatMap(l => (l.needs?.license as string[] | undefined) ?? [])])]
}
/** What the job a person had says they are licensed to do. A journeyman can run the family's trucks. */
const holds = (p: Person, license: string) => {
  const work = p.kid?.firm?.before ?? p.work ?? p.was
  const have = work ? licensesFor(work.careerId, work.level) : []
  return have.includes(license) || (license === 'master_electrician' && have.includes('journeyman'))
}
const asked = (def: CareerDef) => licensesFor(def.id, 0)
export const mayRun = (p: Person, f: Firm) => asked(careerById(f.careerId)).every(l => holds(p, l))
const K = FIRMS.kin
export const kinPay = (f: Firm) => round(clamp(f.base * K.pay * Math.pow(f.places, 0.3), K.least, K.most), 500)
/** Kids who work for you, longest first. */
export const kinIn = (life: Life) => life.people.filter(p => p.alive && p.role === 'child' && p.kid?.firm && !p.kid.firm.owns && p.kid.firm.at === firmOf(life)?.name).sort((a, b) => a.kid!.firm!.since - b.kid!.firm!.since)
/** Kids who own what you handed them. */
export const kinOwners = (life: Life) => life.people.filter(p => p.alive && p.role === 'child' && p.kid?.firm?.owns)
export function joinStanding(life: Life, p: Person): Standing {
  const f = firmOf(life)!
  const needs: Need[] = [must('Done with school', !p.kid?.school, p.kid?.school ? 'Still a student' : 'Yes'), atLeast('Closeness', K.close, p.rel, 0, whole, 'Time together raises it.')]
  for (const l of asked(careerById(f.careerId))) needs.push(must(LICENSES[l], holds(p, l), holds(p, l) ? 'Yes' : 'No', 'You can not teach this one at the kitchen table.'))
  if (p.work) needs.push(atLeast('Pay they would come for', round(p.work.pay * 0.9, 500), kinPay(f), 0, money, 'A bigger business can pay more.'))
  return judge(needs)
}
export function handStanding(life: Life, p: Person): Standing {
  return judge([
    atLeast('Your age', K.age, life.age, 0, whole), atLeast('Years in the business', K.years, life.turn - (p.kid?.firm?.since ?? life.turn), 0, whole, 'They have to know where everything is.'),
    atLeast('Closeness', K.hand, p.rel, 0, whole, 'Time together raises it.'),
  ])
}
/** The job of somebody who owns this. */
export function ownerWork(f: Firm): PersonWork {
  const def = careerById(f.careerId)
  return { careerId: f.careerId, level: levelFor(def, f.places), pay: takeOf(f), title: titleFor(def, f.places) }
}
/** Who takes over if you die while it is still yours. Nobody in the business means it gets sold. */
export const successorOf = (life: Life): Person | null => (firmOf(life) ? kinIn(life)[0] ?? null : null)
const loanOn = (life: Life) => life.money.loans.find(l => l.name === FIRM_LOAN)?.balance ?? 0
/** The part of the business that is really yours, once its loan is paid. */
export const equityOf = (life: Life) => (firmOf(life) ? Math.max(0, valueOf(firmOf(life)!, life.career.perf) - loanOn(life)) : 0)
export const cutOf = (p: Person) => round(takeOf(p.kid!.firm!.owns!) * K.cut, 100)
export const kinCut = (life: Life) => kinOwners(life).reduce((n, p) => n + cutOf(p), 0)
