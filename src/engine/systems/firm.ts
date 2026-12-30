// Running a business: a year of it, opening more places, hiring somebody to run it, and family coming in.
import { BUSINESS, FIRMS, LOANS, balance, careerById, type CareerDef } from '../data'
import type { Firm, Life, Person } from '../types'
import { Rng, stream } from '../rng'
import { missingLine } from '../req'
import { big, bump, clamp, fresh, inline, lerp, money, netWorth, news, regret, round, say, tell, win, withArticle } from '../util'
import { FIRM_LOAN, bossOf, bossStanding, downOf, firmOf, handStanding, joinStanding, keeping, kindOf, cutOf, kinCut, kinIn, kinOwners, kinPay, levelFor, openCost, openStanding, ownerWork, paceLeft, placesWord, salesOf, settleLeft, staffing, takeOf, teamOf, titleFor, type FirmPay } from '../firms'
import { addLoan, monthlyPayment } from './loans'
import { closeFirm, endJob, refreshOpenings } from './career'
import { fieldMood } from './economy'
import { doing, firstName, traitOf } from './people'

const L = FIRMS.lines
const K = FIRMS.kin
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k]).replace(/^the /, 'The ')

/** The day it opens. pay is what a normal first year would bring you. */
export function newFirm(def: CareerDef, name: string, pay: number): Firm {
  const f: Firm = { careerId: def.id, name, places: 1, years: 0, base: pay, first: pay, rep: FIRMS.rep.start, staff: 'right', boss: 'you', keep: 'home', fund: 0, top: 0, most: 1 }
  f.base = f.first = Math.round(pay * (pay / takeOf({ ...f, base: Math.max(pay, 2000) })))
  return f
}
/** Your title and normal pay follow from the business, never the other way round. */
export function sync(life: Life) {
  const job = life.career.job!
  const f = job.firm!
  const def = careerById(f.careerId)
  job.pay = takeOf(f)
  job.level = levelFor(def, f.places)
  job.title = titleFor(def, f.places)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
}
/** Something outside the business changed what you make from it. */
export function repay(life: Life, pay: number) {
  const job = life.career.job!
  if (job.firm) {
    job.firm.base = Math.round(job.firm.base * clamp(pay / Math.max(1, job.pay), 0.2, 3))
    sync(life)
  } else job.pay = Math.round(pay)
}
export function borrow(life: Life, amount: number) {
  const months = BUSINESS.loanYears * 12
  const loan = life.money.loans.find(l => l.name === FIRM_LOAN)
  if (!loan) return void addLoan(life, 'practice', FIRM_LOAN, amount, LOANS.practice.rate, months)
  loan.balance += amount
  loan.original += amount
  loan.months = loan.monthsLeft = months
  loan.payment = monthlyPayment(loan.balance, loan.rate, months)
}
const some = (f: Firm, n: number) => (n === 1 ? `one more ${kindOf(f.careerId).place}` : `${n} more ${kindOf(f.careerId).places}`)

export function openPlaces(life: Life, n: number, pay: FirmPay): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (!Number.isInteger(n) || n < 1) return 'Pick how many to open.'
  const wait = settleLeft(life)
  if (wait) return `The newest one needs ${wait === 1 ? 'another year' : `${wait} more years`} to settle in. A head office lets you open every year.`
  const left = paceLeft(life)
  if (n > left) return left ? `You can open ${left} more this year. Any faster and nobody is watching the first ones.` : 'You opened all you can handle this year.'
  const s = openStanding(life, n, pay)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const down = downOf(f, n, pay)
  const inside = Math.min(f.fund, down)
  const owed = openCost(f, n) - down
  f.fund -= inside
  life.money.cash -= down - inside
  if (owed > 0) borrow(life, owed)
  const [was, pays] = [life.career.job!.title, life.career.job!.pay]
  f.places += n
  f.opened = f.opened?.turn === life.turn ? { turn: life.turn, n: f.opened.n + n } : { turn: life.turn, n }
  sync(life)
  tell(life, 2, 'good', put(L.opened, { what: some(f, n), firm: f.name, cost: money(openCost(f, n)), loan: owed > 0 ? L.loan.replace('{amount}', money(owed)) : '', places: placesWord(f) }))
  bump(life, 'happiness', 3)
  stepUp(life, was, pays)
  return null
}
/** A bigger title is worth stopping for, the first time. */
function stepUp(life: Life, was: string, pays: number) {
  const job = life.career.job!
  const f = job.firm!
  const before = titleFor(careerById(f.careerId), f.most)
  f.most = Math.max(f.most, f.places)
  if (job.title === was || titleFor(careerById(f.careerId), f.most) === before) return
  tell(life, 2, 'good', put(L.level, { firm: job.employer, title: withArticle(job.title), pay: money(job.pay) }))
  big(life, { kind: 'grown', head: job.title, sub: job.employer, from: Math.round(pays), to: Math.round(job.pay) })
  win(life, `Became ${withArticle(job.title)}`, 30 + job.level * 12)
  bump(life, 'reputation', 5)
}

export function hireBoss(life: Life, value: Firm['boss']): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (!FIRMS.bosses.some(b => b.id === value)) return 'Pick one from the list.'
  if (f.boss === value) return 'That is how it works now.'
  const s = bossStanding(life, value)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  f.boss = value
  sync(life)
  say(life, 'work', put(L.boss[value], { firm: f.name }))
  return null
}
export function setStaff(life: Life, value: Firm['staff']): string | null {
  const f = firmOf(life)
  if (!f || !FIRMS.staff.some(s => s.id === value)) return 'You do not own a business.'
  f.staff = value
  sync(life)
  return null
}
export function setKeep(life: Life, value: Firm['keep']): string | null {
  const f = firmOf(life)
  if (!f || !FIRMS.keep.some(s => s.id === value)) return 'You do not own a business.'
  f.keep = value
  return null
}

/** Money you saved in the business, back in your own pocket. */
export function drawOut(life: Life, amount: number): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  const n = Math.round(Math.min(amount, f.fund))
  if (!(n >= 1)) return 'There is nothing saved in the business.'
  const tax = Math.round(n * FIRMS.draw.tax)
  f.fund -= n
  life.money.cash += n - tax
  say(life, 'money', put(L.draw, { amount: money(n), firm: f.name, tax: money(tax) }))
  return null
}
/** Yearly odds that a place like this has to close, before size spreads it out. */
export function riskOf(life: Life, f: Firm): number {
  const def = careerById(f.careerId)
  const eco = balance(life).economy.phases[life.world.phase]
  const C = FIRMS.close
  const crew = f.staff === 'lean' ? C.lean : f.staff === 'extra' ? C.extra : 1
  return clamp(def.layoff * eco.layoff * fieldMood(life, def.group).layoff * clamp(1.9 - life.career.perf / 62, 0.4, 2) * clamp(1.7 - f.rep / 70, 0.5, 1.5) * crew, 0, 0.5)
}
const strength = (f: Firm) => Math.pow(f.places, kindOf(f.careerId).fall ?? 1)

/** A year of it: what people said, what came in, what you kept and what did not make it. */
export function firmYear(life: Life, rng: Rng, extra: number): { salary: number; bonus: number; other: number } {
  const job = life.career.job!
  const f = job.firm!
  const def = careerById(f.careerId)
  const { perf, effort } = life.career
  const eco = balance(life).economy.phases[life.world.phase]
  const mood = fieldMood(life, def.group)
  const [R, D] = [FIRMS.rep, FIRMS.drift]

  const isNew = f.opened && f.opened.turn >= life.turn - 1 ? f.opened.n / f.places : 0
  const heading = staffing(f).rep + bossOf(f).rep + R.effort[effort] + (perf - 50) * R.perf + (kinIn(life).length ? R.kin : 0) + (f.hot ? FIRMS.hot.rep : 0) - isNew * R.grow - Math.log10(f.places) * R.size
  f.rep = Math.round(clamp(lerp(f.rep, heading, R.pull) + rng.normal(0, R.noise), 5, 98) * 10) / 10
  const room = 1 - clamp((f.base / f.first - 1) / (D.most - 1), 0, 1)
  const better = lerp(D.low, D.high, clamp((perf - 40) / 40, 0, 1))
  f.base = Math.round(f.base * (1 + (better > 0 ? better * room * mood.raise * eco.raise : better)))
  f.years++
  sync(life)

  const wide = (def.swing ?? 0) * Math.max(FIRMS.swing.least, 1 - FIRMS.swing.size * Math.log10(f.places))
  const swing = clamp(1 + rng.normal(0, wide) + (life.world.phase === 'boom' ? 0.1 : life.world.phase === 'recession' ? -0.22 : 0) + (mood.hire - 1) * 0.3 + (perf - 50) / 250, 0.35, 1.8)
  const sales = round(salesOf(f) * (1 + (swing - 1) * 0.5), 1000)
  const take = Math.round(job.pay * swing * (1 + extra))
  const kept = Math.round(take * keeping(f).share)
  const how = swing < 0.85 ? 'slow' : swing > 1.15 ? 'big' : 'steady'
  f.fund += kept
  f.last = { sales, take, how }
  tell(life, 3, how === 'slow' ? 'bad' : how === 'big' ? 'good' : 'work', put(fresh(life, rng, L.year[how]), { firm: f.name, sales: money(sales), take: money(take) }))
  const passed = FIRMS.figures.filter(n => sales >= n && f.top < n).at(-1)
  if (passed) {
    tell(life, 2, 'good', put(L.record, { firm: f.name, amount: money(passed) }))
    big(life, { kind: 'sales', head: money(passed), sub: put(L.sales, { firm: f.name }), from: f.top, to: sales, net: Math.round(netWorth(life)) })
    win(life, `Built ${f.name} to ${money(passed)} in yearly sales`, 30 + FIRMS.figures.indexOf(passed) * 22)
  }
  f.top = Math.max(f.top, sales)
  const best = life.career.best
  life.career.best = { sales: Math.max(best?.sales ?? 0, sales), places: Math.max(best?.places ?? 0, f.places), name: !best || sales >= best.sales ? f.name : best.name }

  // Nobody can fire you. The bank account can
  const risk = riskOf(life, f)
  if (rng.chance(risk / strength(f))) {
    const need = Math.round(job.pay * FIRMS.cushion.years)
    if (f.fund >= need) {
      f.fund -= need
      tell(life, 2, 'bad', put(L.cushion, { firm: f.name, amount: money(need) }))
      bump(life, 'stress', 6)
      return { salary: take - kept, bonus: 0, other: 0 }
    }
    closeFirm(life)
    return { salary: (take - kept) * 0.4, bonus: 0, other: 0 }
  }
  const H = FIRMS.hot
  if (f.hot) {
    if (!--f.hot) {
      delete f.hot
      say(life, 'work', put(L.cooled, { firm: f.name }))
    }
  } else if (f.places >= H.from && rng.chance(clamp((f.rep - H.over) * H.odds, 0, H.most))) {
    f.hot = H.years
    tell(life, 1, 'good', put(L.hot, { firm: f.name }))
    news(life, 'hot', { firm: f.name })
  }
  const S = FIRMS.shake
  if (f.places >= S.from && rng.chance(clamp((risk / def.layoff) * S.odds + Math.max(0, isNew - S.calm) * S.fast, 0, 0.6))) {
    const n = Math.max(2, Math.round(f.places * rng.range(S.low, S.high)))
    losePlaces(life, n, L.shaken, 1)
    news(life, 'shaken', { firm: f.name, n: `${n} ${kindOf(f.careerId).places}` })
    delete f.hot
    regret(life, `Closed ${n} ${kindOf(f.careerId).places} at once`, 20)
    return { salary: take - kept, bonus: 0, other: 0 }
  }
  const lost = f.places > 1 ? Math.min(f.places - 1, Math.floor(f.places * risk * FIRMS.close.share + rng.next())) : 0
  if (lost) losePlaces(life, lost, life.world.phase === 'recession' ? L.slump : '')
  return { salary: take - kept, bonus: 0, other: 0 }
}
export function losePlaces(life: Life, n: number, why = '', size: 1 | 2 = 2) {
  const f = firmOf(life)!
  f.places -= n
  sync(life)
  tell(life, size, 'bad', put(L.closed, { what: n === 1 ? `one of your ${kindOf(f.careerId).places}` : `${n} of your ${kindOf(f.careerId).places}`, firm: f.name, why, places: placesWord(f) }))
  bump(life, 'happiness', -3)
  bump(life, 'stress', 4)
}

// ---- Family ----
const child = (life: Life, who: string) => life.people.find(p => p.id === who && p.alive && p.role === 'child' && p.age >= 18 && p.kid)
export function bringIn(life: Life, who: string): string | null {
  const f = firmOf(life)
  const p = child(life, who)
  if (!f || !p) return 'That only works with a grown child and a business of your own.'
  if (p.kid!.firm) return `${firstName(p)} already works there.`
  if (p.kid!.retiredAt) return `${firstName(p)} is retired.`
  const s = joinStanding(life, p)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  p.kid!.firm = { since: life.turn, at: f.name, before: p.work ?? null }
  p.work = { careerId: f.careerId, level: 0, pay: kinPay(f), title: `Manager at ${f.name}` }
  delete p.was
  p.rel = clamp(p.rel + 5, 0, 100)
  tell(life, 2, 'people', put(L.joined, { name: firstName(p), firm: f.name }))
  bump(life, 'happiness', 5)
  return null
}
/** The business is gone, so whoever worked in it needs something else. */
export function letGo(life: Life, name: string) {
  for (const p of life.people) if (p.kid?.firm?.at === name && !p.kid.firm.owns) leave(life, p, name)
}
function leave(life: Life, p: Person, name: string) {
  const { before } = p.kid!.firm!
  delete p.kid!.firm
  p.work = before
  if (!before) p.was = { careerId: 'office', level: 0, pay: 45000 }
  else if (p.alive) say(life, 'people', put(L.back, { firm: name, name: firstName(p), job: withArticle(inline(doing(p))) }))
}
/** It is theirs now, and so is what is left of the loan. */
export function handOver(life: Life, who: string): string | null {
  const f = firmOf(life)
  const p = child(life, who)
  if (!f || !p?.kid!.firm || p.kid!.firm.owns) return 'Bring them into the business first.'
  const s = handStanding(life, p)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const loan = life.money.loans.find(l => l.name === FIRM_LOAN)
  give(p, f, loan?.balance ?? 0)
  life.money.loans = life.money.loans.filter(l => l !== loan)
  const name = firstName(p)
  delete life.career.job!.firm
  endJob(life, `Handed it to ${name}`)
  if (life.age >= K.retire) {
    life.career.retired = true
    life.career.retiredAge = life.age
  }
  refreshOpenings(life)
  p.rel = clamp(p.rel + 8, 0, 100)
  tell(life, 1, 'good', put(L.handed, { firm: f.name, name, cut: `${Math.round(K.cut * 100)}%` }))
  life.memory.flags.handed_down = life.age
  win(life, `Handed ${f.name} down to ${name}`, 85)
  bump(life, 'happiness', 8)
  bump(life, 'stress', -12)
  return null
}
export function give(p: Person, f: Firm, debt: number) {
  p.kid!.firm!.owns = f
  p.kid!.firm!.debt = Math.round(debt)
  p.work = ownerWork(f)
}
/** A year for a grown child in the business, whoever owns it. True when that was their working life this year. */
export function kinYear(life: Life, p: Person): boolean {
  const mine = p.kid?.firm
  if (!mine || !p.work) return false
  if (!mine.owns) {
    // Brothers and sisters keep their jobs for as long as somebody in the family owns it
    if (firmOf(life)?.name !== mine.at && !kinOwners(life).some(o => o.kid!.firm!.owns!.name === mine.at)) {
      leave(life, p, mine.at)
      return true
    }
    p.work.pay = Math.min(K.most, round(p.work.pay * (1 + K.raise), 100))
    return true
  }
  const f = mine.owns
  const rng = stream(life, `kin-firm-${p.id}`)
  const name = firstName(p)
  const slump = life.world.phase === 'recession'
  const drive = traitOf(p).drive * 0.5 + p.kid!.stats.discipline / 200
  const n = Math.max(1, Math.round(f.places * K.step))
  f.years++
  f.rep = Math.round(clamp(lerp(f.rep, 44 + drive * 30, 0.2) + rng.normal(0, FIRMS.rep.noise), 10, 95))
  mine.debt = Math.max(0, Math.round((mine.debt ?? 0) - (mine.debt ?? 0) * K.debt - 500))
  if (rng.chance(slump ? K.slump : K.slip)) {
    if (f.places - n < 1) {
      const small = f.places === 1 && !rng.chance(0.35)
      if (!small) {
        p.was = mine.before ?? { careerId: 'office', level: 0, pay: 45000 }
        p.work = null
        delete p.kid!.firm
        tell(life, 2, 'bad', put(L.kinGone, { firm: f.name, name }))
        news(life, 'kinGone', { name })
        bump(life, 'happiness', -7)
        regret(life, `${f.name} closed after you handed it down`, 30)
        return true
      }
    } else {
      f.places -= n
      say(life, 'people', put(L.kinDown, { name, firm: f.name, places: placesWord(f) }))
    }
  } else if (!slump && rng.chance(K.grow + drive * K.drive)) {
    f.places += n
    const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= f.places)!
    if (boss.id !== 'you' && (bossOf(f).limit ?? 1e9) < f.places) f.boss = boss.id
    say(life, 'people', put(L.kinUp, { name, firm: f.name, places: placesWord(f, f.places) }))
  }
  give(p, f, mine.debt)
  return true
}
/** What your kids send you from the business you handed down. */
export function kinMoney(life: Life): number {
  for (const p of kinOwners(life)) say(life, 'money', put(L.cut, { name: firstName(p), amount: money(cutOf(p)), firm: p.kid!.firm!.owns!.name }))
  return kinCut(life)
}
/** The words for somebody taking over: how many places and people. */
export const takeOverWords = (f: Firm) => ({ firm: f.name, places: placesWord(f), staff: String(teamOf(f)) })

/** What an event did to the business. */
export function firmFx(life: Life, fx: { rep?: number; places?: number; base?: number }, fund: number) {
  const f = firmOf(life)
  if (!f) return
  if (fx.rep) f.rep = clamp(f.rep + fx.rep, 5, 98)
  if (fx.base) f.base = Math.round(f.base * (1 + fx.base))
  if (fund) f.fund = Math.max(0, Math.round(f.fund + fund))
  if (fx.places) f.places = Math.max(1, f.places + fx.places)
  const [was, pays] = [life.career.job!.title, life.career.job!.pay]
  sync(life)
  if ((fx.places ?? 0) > 0) stepUp(life, was, pays)
}
