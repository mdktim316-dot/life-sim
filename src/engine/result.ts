// What came of a decision: the answer, what it changed and why. Worked out from the life before and after, so nothing extra is saved.
import { teamOf } from './crew'
import text from '../data/results.json'
import { FIRMS, NEWS, PROS, SPORTS, sportPos, ACTIVITIES, AERO, HOMES, LOANS, LOVE, balance, careerById, carName, cityById, clubById, findEvent, gradProgram, majorById, trackById, type Track } from './data'
import type { Action, Big, Life, Person, Place, StatKey } from './types'
import { inline, invested, money, netWorth, sum, totalDebt, withArticle } from './util'
import { currentGpa } from './cond'
import { atLeast, whole, type Need, type Standing } from './req'
import { internLabel } from './systems/intern'
import { entryStanding, promotionStanding, raiseStanding } from './standing'
import { changeStanding } from './forms'
import { partOf, coverOf, formName, formOf, allFirms, S as SEVERAL, viewAs, bossOf, bossStanding, firmOf, habitCost, mineOf, proceeds, handStanding, joinStanding, keeping, kinCut, kindOf, openStanding, placesWord, staffing, takeOf } from './firms'
import { planOptions } from './careers/coach'
import { aeroMoves, astronautOdds } from './careers/aero'
import { effortOf, openingStanding, payTop, perfTarget } from './systems/career'
import { carQuote, incomeForLender } from './systems/cars'
import { findListing } from './systems/dealers'
import { fill } from './systems/events'
import { findHome, homeQuote, lenderIncome, loanOf, theHome } from './systems/homes'
import { partPay, partStanding, partTime, recruiterStanding } from './systems/hiring'
import { clinicView, planView } from './systems/kids'
import { appeal, around } from './systems/love'
import { loanWord } from './systems/loans'
import { rentCost } from './systems/money'
import { afford } from './systems/afford'
import { budget, freeCash, ownsBudget } from './systems/budget'
import { activityCost } from './systems/activities'
import { crowdOf, popTarget } from './systems/social'
import { active, proNext, proSkill, rulesOf } from './systems/pro'
import { aidName, athletic, offers, skillNext, skillOf, teamHours, tryStanding } from './systems/sport'
import { firstName, kidsBill, mateOf, spousePay } from './systems/people'
import { backStanding, couches } from './systems/nest'
import { rentalStanding, rentals } from './systems/rentals'
import { findSchool, gedStanding, gradeTarget, schoolStanding, testInfo, yearsLeft } from './systems/school'
import { goalName } from './systems/goals'
import { lineMoves, moveCost, trackOf, trackStanding, trackWords } from './systems/tracks'
import { timeLeft } from './systems/activities'

export type Tone = 'good' | 'bad' | 'plain'
/** One number that moved. Money gets a line of its own, everything else is a chip. */
export interface Change { label: string; from: string; to: string; by: string; tone: Tone; money: boolean }
export interface Result {
  proceeds?: { label: string; amount: number; flat?: true }[]
  tone: Tone; stamp: string; title: string; pick?: string; story: string[]; why?: string; changes: Change[]; needs: Need[]; big?: Big
  /** What the button that keeps you on this page says. Missing means there is nothing left to do here. */
  stay?: string
  /** Staying is the natural next step, like going back to the car after the inspection */
  lead?: boolean
  next?: { page: string; label: string }
  /** The old choice this goes back to */
  because?: string
  /** Nothing went through, so there is no line in the log to go back to */
  blocked?: boolean
}
interface Words { stamp: string; title: string; why?: string; stay?: string; lead?: boolean; next?: string[] }
type Table = Record<string, Record<string, Words>>
const ACTIONS = text.actions as unknown as Table
const CARDS = text.cards as unknown as Record<string, Words> & Table
const SET = text.settings
export const RESULT_WORDS = { done: text.done, missing: text.missing }

const pct = (n: number, d = 0) => `${(n * 100).toFixed(d)}%`
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '').replace(/^(the|your|an?) /, m => m[0].toUpperCase() + m.slice(1)).replace(/\.\./g, '.')

// ---- What changed ----
const monthly = (life: Life) => sum(life.money.loans.filter(l => l.status === 'repay').map(l => l.payment))
const STATS: [StatKey, string][] = [['happiness', 'Happiness'], ['health', 'Health'], ['smarts', 'Smarts'], ['looks', 'Looks'], ['stress', 'Stress'], ['discipline', 'Discipline'], ['reputation', 'Reputation']]
export function changesOf(a: Life, b: Life, id?: string): Change[] {
  // Your job line and how it runs come from the business the button was on. Everything else is your whole life
  const [was_, now_] = [viewAs(a, id), viewAs(b, id)]
  const out: Change[] = []
  const cash = (label: string, x: number, y: number, up: Tone = 'good', least = 1) => {
    if (Math.abs(y - x) < least) return
    out.push({ label, from: money(x), to: money(y), by: `${y > x ? '+' : '-'}${money(Math.abs(y - x))}`, tone: up === 'plain' ? 'plain' : (y > x) === (up === 'good') ? 'good' : 'bad', money: true })
  }
  const num = (label: string, x: number, y: number, up: Tone = 'good', show = whole, least = 1) => {
    if (show(x) === show(y) && Math.abs(y - x) < least) return
    const by = Math.abs(y - x)
    out.push({ label, from: show(x), to: show(y), by: `${y > x ? '+' : '-'}${show === whole ? Math.max(1, Math.round(by)) : show(by)}`, tone: (y > x) === (up === 'good') ? 'good' : 'bad', money: false })
  }
  cash('Cash', a.money.cash, b.money.cash)
  if (ownsBudget(a) && ownsBudget(b) && !a.edu.current && !b.edu.current) cash('Free cash a year', freeCash(a), freeCash(b), 'good', 50)
  cash('Spouse pay a year', spousePay(a), spousePay(b))
  cash('Child care a year', kidsBill(a).care, kidsBill(b).care, 'bad')
  if (was_.career.job && now_.career.job || !id) cash(firmOf(was_) ? 'You take home' : 'Salary', was_.career.job?.pay ?? 0, now_.career.job?.pay ?? 0)
  cash('Loan payments a month', monthly(a), monthly(b), 'bad')
  if (a.age >= 18 && !a.edu.current && !b.edu.current) cash('Rent a month', rentCost(a) / 12, rentCost(b) / 12, 'bad')
  cash('Invested', invested(a), invested(b))
  cash('Total debt', totalDebt(a), totalDebt(b), 'bad')
  if (Math.abs(netWorth(b) - netWorth(a) - (b.money.cash - a.money.cash)) > 1) cash('Net worth', netWorth(a), netWorth(b), 'good', 50)
  num('Credit score', a.credit, b.credit)
  for (const [key, label] of STATS) num(label, a.stats[key], b.stats[key], key === 'stress' ? 'bad' : 'good')
  if (was_.career.job && now_.career.job && !id) num('Performance', a.career.perf, b.career.perf)
  const [coach, was] = [b.career.coach, a.career.coach]
  if (coach && was) {
    num('Coaching skill', was.craft, coach.craft)
    num('Pressure on you', was.seat, coach.seat, 'bad')
    num('How good the team is', was.build, coach.build)
  }
  num('Network', a.edu.network, b.edu.network)
  if (a.edu.pop && b.edu.pop) num('Popularity', a.edu.pop, b.edu.pop)
  if (a.edu.prof && b.edu.prof) num('Professors', a.edu.prof, b.edu.prof)
  if ((a.edu.current || a.edu.k12) && currentGpa(a)) num('GPA', currentGpa(a), currentGpa(b), 'good', n => n.toFixed(2), 0.005)
  const moved = b.people.flatMap(p => { const was = a.people.find(x => x.id === p.id); return was && p.alive && Math.abs(p.rel - was.rel) >= 1 ? [{ p, was: was.rel }] : [] })
  if (moved.length < 4) for (const { p, was } of moved) num(firstName(p), was, p.rel)
  else num('People you know', sum(moved.map(m => m.was)) / moved.length, sum(moved.map(m => m.p.rel)) / moved.length)
  if (a.age === b.age && a.age >= 14) num('Free hours a week', timeLeft(a), timeLeft(b))
  return out
}

/** The price of a business and everything that came out of it. */
function saleLines(before: Life, price: number, part: number) {
  const q = proceeds(before, price, part)
  return [{ label: 'The price', amount: q.price }, { label: 'Fees', amount: -q.fee }, { label: 'Taxes', amount: -q.tax }, { label: 'The business loan', amount: -q.debt }, { label: 'You keep', amount: q.keep }].filter(l => l.amount)
}

// ---- Requirements behind an answer ----
/** The checklist somebody on the other side went through, if there was one. */
export function checklist(life: Life, action: Action): Need[] {
  if (firmAt(action)) life = viewAs(life, firmAt(action))
  const of = (s: Standing | null | undefined) => s?.needs ?? []
  switch (action.t) {
    case 'applyJob': { const o = life.career.openings.find(x => x.id === action.openingId); return o ? of(openingStanding(life, o)) : [] }
    case 'startCareer': return of(entryStanding(life, careerById(action.careerId), 0))
    case 'partJob': { const p = partTime(action.id); return p ? of(partStanding(life, p)) : [] }
    case 'recruiter': return of(recruiterStanding(life))
    case 'rent': { const r = rentals(life).find(x => x.id === action.id); return r ? of(rentalStanding(life, r)) : [] }
    case 'couch': return of(couches(life).find(c => c.p.id === action.who)?.standing)
    case 'track': return action.id ? of(trackStanding(life, trackById(action.id))) : []
    case 'aero': return of(aeroMoves(life).find(m => m.id === action.id)?.standing)
    case 'line': return of(lineMoves(life).find(l => l.careerId === action.careerId)?.standing)
    case 'askRaise': return life.career.job ? of(raiseStanding(life, payTop(life))) : []
    case 'grow': return firmOf(life) ? of(openStanding(life, action.n, action.pay)) : []
    case 'firmForm': return firmOf(life) ? of(changeStanding(life, firmOf(life)!, { form: action.form, ...(action.asS ? { asS: true as const } : {}) }, action.partner)) : []
    case 'firmBoss': return firmOf(life) ? of(bossStanding(life, action.value)) : []
    case 'bringIn': case 'handOver': { const p = life.people.find(x => x.id === action.who); return p && firmOf(life) ? of((action.t === 'bringIn' ? joinStanding : handStanding)(life, p)) : [] }
    case 'askPromotion': return of(promotionStanding(life)?.standing)
    case 'applyCollege': { const c = findSchool(life, action.id); return c ? of(schoolStanding(life, c)) : [] }
    case 'ged': return of(gedStanding(life))
    case 'tryout': return of(tryStanding(life, action.sport, action.pos))
    case 'sign': return of(offers(life).find(o => o.school.name === action.school)?.standing)
    case 'buyCar': { const l = findListing(life, action.listing); return l ? carQuote(life, l, action.pay, action.down, action.months, action.tradeIn).needs : [] }
    case 'buyHome': { const l = findHome(life, action.listing); return l ? homeQuote(life, l, action.pay, action.down, action.years, action.use).needs : [] }
    case 'askOut': { const p = around(life).find(x => x.id === action.who); return p ? wantsOf(life, p) : [] }
    default: return []
  }
}
const wantsOf = (life: Life, p: Person): Need[] => { const a = appeal(life, p); return [atLeast(a.wants[0].toUpperCase() + a.wants.slice(1), a.need, a.have, 12, whole)] }
/** The first raise is only part of it. */
const climbs = (t: Track) => (t.pay > 1.01 && !t.fellow ? ' The pay gets there over two years.' : '')
const trainingWords = (b: Life) => { const { track, left, pay } = b.career.training!; return { name: inline(trackById(track).name), reason: `${left === 1 ? 'One year' : `${left} years`} at ${money(b.career.job!.pay)}, down from ${money(pay)}. Then the higher pay starts.` } }
const missing = (life: Life, action: Action) => checklist(life, action).filter(n => !n.ok)

// ---- Which answer it was ----
const firmAt = (action: Action) => ('firm' in action && action.t !== 'firmMain' ? action.firm : undefined)
const gone = (life: Life, id: string) => !allFirms(life).some(o => o.job.firm!.id === id)
interface Verdict { key: string; tone?: Tone; sale?: Result['proceeds']; words?: Record<string, string>; needs?: Need[] }
function verdict(a: Life, b: Life, action: Action): Verdict | null {
  const at = firmAt(action)
  if (at) [a, b] = [viewAs(a, at), gone(b, at) ? { ...b, career: { ...b.career, job: null } } : viewAs(b, at)]
  const name = (id: string) => { const p = b.people.find(x => x.id === id) ?? around(a).find(x => x.id === id); return p ? firstName(p) : 'They' }
  const yes = (words: Record<string, string> = {}, tone: Tone = 'good'): Verdict => ({ key: 'yes', tone, words })
  const no = (words: Record<string, string> = {}, needs = missing(a, action)): Verdict => ({ key: 'no', tone: 'bad', words, needs })
  const odds = (s: Standing | null | undefined) => ({ odds: pct(s?.odds ?? 0) })
  switch (action.t) {
    case 'applyJob': {
      const o = a.career.openings.find(x => x.id === action.openingId)!
      if (b.pending.length > a.pending.length) return null
      return b.career.job !== null && b.career.job.employer === o.employer && careerById(o.careerId).selfEmployed ? yes({ firm: o.employer }) : no({ employer: cap(o.employer), ...odds(openingStanding(a, o)) })
    }
    case 'startCareer': return careerById(action.careerId).selfEmployed ? { key: 'firm', tone: 'good', words: { firm: allFirms(b).find(o => !allFirms(a).some(x => x.job.firm!.id === o.job.firm!.id))!.job.employer } } : yes({ title: withArticle(b.career.job!.title) })
    case 'grow': {
      const [was, f] = [firmOf(a)!, firmOf(b)!]
      const kind = kindOf(f.careerId)
      return yes({ what: action.n === 1 ? `one more ${kind.place}` : `${action.n} more ${kind.places}`, places: placesWord(f), take: money(takeOf(f)), old: money(takeOf(was)), more: `${teamOf(f) - teamOf(was)}` })
    }
    case 'firmBoss': return { key: action.value, tone: 'good', words: { firm: firmOf(b)!.name, take: money(takeOf(firmOf(b)!)), limit: String(bossOf(firmOf(b)!).limit ?? '') } }
    case 'firmSell': { const bid = firmOf(a)!.bids!.list.find(x => x.id === action.id)!; const f = firmOf(b); return f ? { key: 'part', tone: 'good', words: { firm: f.name, mine: pct(mineOf(f)), take: money(takeOf(f)) }, sale: saleLines(a, bid.price, partOf(bid)) } : { ...yes({ firm: firmOf(a)!.name }), sale: saleLines(a, bid.price, partOf(bid)) } }
    case 'firmForm': return yes({ firm: firmOf(b)!.name, form: `${/^[LS]/.test(formName(firmOf(b)!)) && firmOf(b)!.form !== 'lp' ? 'an' : 'a'} ${formName(firmOf(b)!)}`, line: formOf(firmOf(b)!).line })
    case 'firmDraw': return yes({ amount: money(b.money.cash - a.money.cash), left: money(firmOf(b)!.fund) })
    case 'bringIn': return yes({ name: name(action.who), firm: firmOf(b)!.name, pay: money(b.people.find(p => p.id === action.who)!.work!.pay) })
    case 'handOver': return yes({ name: name(action.who), firm: firmOf(a)!.name, cut: money(kinCut(b)) })
    case 'recruiter': { const n = b.career.openings.filter(o => o.via === 'recruiter').length; return n ? yes({ found: n === 1 ? 'One job' : `${['Two', 'Three', 'Four', 'Five'][n - 2]} jobs` }) : { key: 'no', tone: 'plain' } }
    case 'partJob':
      if (b.career.part === a.career.part) return null
      return b.career.part ? yes({ title: withArticle(partTime(b.career.part)!.title), hours: String(balance(b).school.jobHours[b.edu.hours]), pay: money(partPay(b)) }) : { key: 'no', tone: 'plain', words: { hours: String(balance(a).school.jobHours[a.edu.hours]) } }
    case 'track': {
      if (!action.id) return { key: 'none', tone: 'plain', words: { name: inline(trackOf(a)?.name ?? '') } }
      const t = trackById(action.id)
      if (b.career.training) return { key: 'training', tone: 'good', words: trainingWords(b) }
      return trackOf(b)?.id !== t.id ? no() : { key: trackOf(a) ? 'moved' : 'yes', tone: 'good', words: { name: trackOf(a) ? inline(t.name) : t.name, reason: trackOf(a) ? moveCost(a, t).line : `${trackWords(t)}.${climbs(t)} ${t.exits.length ? 'It also opens doors later. They are listed with your specialty.' : ''}` } }
    }
    case 'aero': {
      const [id, who] = action.id.split(':')
      if (id === 'clear') return b.pending.length > a.pending.length ? null : no()
      if (id === 'astronaut') return b.career.job?.careerId === 'astronaut' ? { key: 'astronaut', tone: 'good' } : { key: 'passed', tone: 'plain', words: { odds: pct(astronautOdds(a)) } }
      const m = AERO.moves
      return { key: id, tone: 'good', words: { company: who ?? '', title: inline(b.career.job?.title ?? ''), years: String(m.night.years), hours: String(m.night.hours), pay: pct(trackById('aero_test').boost!.pay) } }
    }
    case 'line': return b.career.job?.careerId === action.careerId ? yes({ name: inline(careerById(action.careerId).name), reason: lineMoves(a).find(l => l.careerId === action.careerId)?.line ?? '' }) : no()
    case 'quitJob': return yes({ employer: a.career.job!.employer }, 'plain')
    case 'retire': return yes()
    case 'askRaise': return (b.career.job?.pay ?? 0) > (a.career.job?.pay ?? 0) ? yes({ perf: whole(a.career.perf) }) : no(odds(raiseStanding(a, payTop(a))))
    case 'askPromotion': {
      if (b.pending.length > a.pending.length) return null
      const step = promotionStanding(a)
      if (b.career.job && b.career.job.level > a.career.job!.level) return yes({ title: withArticle(b.career.job.title) })
      return no({ title: step?.title ?? '', reason: step?.standing.status === 'ready' ? `You had everything. They had a ${pct(step.seat?.odds ?? 0)} chance of picking you, and this year it went to somebody else.` : `It was a close call at ${odds(step?.standing).odds}. Meet the last of it and it is yours.` })
    }
    case 'applyCollege': {
      const c = findSchool(a, action.id)!
      const s = schoolStanding(a, c)
      return b.edu.offers.some(o => o.id === action.id) ? yes({ school: c.name, reason: s.status === 'ready' ? `You met everything they ask for. ${b.edu.k12 ? 'Your seat waits until you graduate.' : 'You can start this year.'}` : `It was a close call at ${pct(s.odds)}, and it went your way.` }) : no({ school: c.name, ...odds(s) })
    }
    case 'enroll': { const n = yearsLeft(b, b.edu.current?.programId ?? ''); return yes({ school: b.edu.current?.schoolName ?? 'school', years: `${n} year${n === 1 ? '' : 's'}` }) }
    case 'sat': return yes({ score: b.log.at(-1)?.text.match(/\d{3,4}/)?.[0] ?? String(b.edu.sat) }, (b.edu.sat ?? 0) > (a.edu.sat ?? 0) ? 'good' : 'plain')
    case 'ged': return b.edu.level === 'ged' ? yes() : no()
    case 'changeMajor': return yes({ major: inline(majorById(action.major).name), reason: b.edu.current!.credits < a.edu.current!.credits ? 'Some of what you already took does not count toward it, so graduation moves back.' : 'It is early enough that everything you took still counts.' })
    case 'leaveSchool': return yes({}, 'plain')
    case 'tryout': {
      const sport = SPORTS.sports[action.sport].word
      return b.sport.team ? yes({ sport, pos: sportPos(action.sport, action.pos).name.toLowerCase() }) : no({ sport, ...odds(tryStanding(a, action.sport, action.pos)) })
    }
    case 'enterDraft': return b.pending.length > a.pending.length ? null : yes()
    case 'hangUp': return yes({ age: String(b.age), reason: proEnd(b) }, 'plain')
    case 'askTrade': return yes({ team: a.sport.pro!.team }, 'plain')
    case 'cutBack': return yes({ amount: money(b.money.habit), was: money(a.money.habit) })
    case 'stopKin': return yes({ amount: money(a.money.kin) }, 'plain')
    case 'drill': return yes({ skill: whole(skillOf(b, action.sport)), athletic: whole(athletic(b)) })
    case 'quitTeam': return yes({ reason: a.sport.team!.share > 0 ? `The scholarship ends with it, so school costs ${money(b.edu.current?.yearlyCost ?? 0)} a year from here.` : 'You get the hours back. What you learned fades slowly if you ever want to try again.' }, 'plain')
    case 'sign': {
      const o = offers(a).find(x => x.school.name === action.school)
      if (!o) return no({ school: action.school })
      const deal = `${aidName(o)}. ${o.play}. ${o.you < 100 ? 'It costs you nothing' : `About ${money(o.you)} a year is on you`}.`
      return b.edu.k12 ? { key: 'commit', tone: 'good', words: { school: o.school.name, reason: `${o.you < 100 ? 'It would cost you nothing.' : `About ${money(o.you)} a year would be on you.`} You sign for real when you graduate, and you can still change your mind.` } } : yes({ school: o.school.name, reason: deal })
    }
    case 'moreClasses': return yes({ gpa: currentGpa(b).toFixed(2) })
    case 'premed': return action.value ? yes() : { key: 'no', tone: 'plain' }
    case 'path': return action.value ? yes({ goal: gradProgram(action.value)!.goal! }) : { key: 'no', tone: 'plain' }
    case 'buyCar': {
      const l = findListing(a, action.listing)!
      const q = carQuote(a, l, action.pay, action.down, action.months, action.tradeIn)
      if (b.garage.length && b.garage[0].id !== a.garage[0]?.id) return { key: q.financed > 0 ? 'loan' : 'cash', tone: 'good', words: { car: carName(l.modelId), credit: whole(a.credit), income: money(incomeForLender(a)), share: pct(q.shareOfIncome), limit: pct(LOANS.autoRules.maxPaymentToIncome), running: money(q.running) } }
      return no({ car: carName(l.modelId) })
    }
    case 'sellCar': { const c = a.garage.find(x => x.id === action.carId)!; const sold = b.pastCars.at(-1)!.sold; return yes({ car: carName(c.modelId), reason: c.paid ? `You paid ${money(c.paid)} for it and got ${money(sold)} back${c.spent > 200 ? `, after putting ${money(c.spent)} into it` : ''}.` : 'It was a gift, so all of it is yours.' }, c.paid && sold < c.paid * 0.4 ? 'plain' : 'good') }
    case 'giveCar': return yes({ who: name(action.personId) })
    case 'upgradeCar': return yes({ car: carName(b.garage.find(c => c.id === action.carId)!.modelId) })
    case 'buyHome': {
      const l = findHome(a, action.listing)!
      const q = homeQuote(a, l, action.pay, action.down, action.years, action.use)
      if (b.homes.length > a.homes.length) return { key: q.financed > 0 ? 'loan' : 'cash', tone: 'good', words: { home: theHome(l.name), credit: whole(a.credit), income: money(lenderIncome(a)), share: pct(q.share), limit: pct(HOMES.mortgageRules.maxDebtToIncome) } }
      return no({ home: theHome(l.name) })
    }
    case 'homeUse': return { key: action.value, tone: 'good', words: { home: theHome(b.homes.find(h => h.id === action.homeId)!.name) } }
    case 'renovate': case 'fixHome': return yes({ home: theHome(b.homes.find(h => h.id === action.homeId)!.name) })
    case 'refiHome': {
      const [x, y] = [a.homes.find(h => h.id === action.homeId)!, b.homes.find(h => h.id === action.homeId)!]
      const [old, now] = [loanOf(a, x), loanOf(b, y)]
      if (x.loanId === y.loanId) return no({ home: theHome(x.name) })
      return yes({ home: theHome(x.name), reason: old ? `The rate goes from ${pct(old.rate, 2)} to ${pct(now!.rate, 2)}.` : `You borrow at ${pct(now!.rate, 2)}, with the house behind it.` })
    }
    case 'sellHome': { const h = a.homes.find(x => x.id === action.homeId)!; const sold = b.pastHomes.at(-1)!.sold; const made = sold - h.paid - h.put; return yes({ home: theHome(h.name), reason: made >= 0 ? `It sold for ${money(made)} more than you put into it, before fees.` : `It sold for ${money(-made)} less than you put into it.` }, made < 0 ? 'plain' : 'good') }
    case 'giveHome': return yes({ who: name(action.personId) })
    case 'housing': case 'rent': case 'couch': case 'sleep': {
      const p = b.place
      const moved = a.housing !== b.housing || a.place?.id !== p?.id
      if (b.housing === 'parents' && moved) return { key: 'home', tone: 'good', words: {} }
      if (action.t === 'housing' && action.value === 'parents') return { key: 'homeNo', tone: 'bad', words: {}, needs: backStanding(a).needs.filter(n => !n.ok) }
      if (action.t === 'couch') { const who = name(action.who); return moved ? yes({ who }, 'plain') : no({ who }, couches(a).find(c => c.p.id === action.who)?.standing.needs.filter(n => !n.ok) ?? []) }
      if (action.t === 'sleep') return { key: action.at, tone: 'plain', words: {} }
      const want = action.t === 'rent' ? rentals(a).find(r => r.id === action.id) : undefined
      if (!moved) return no({ hood: want?.hood ?? 'that part of town' }, want ? rentalStanding(a, want).needs.filter(n => !n.ok) : [])
      return yes({ hood: p?.hood ?? 'town', reason: rentReason(p!) }, 'good')
    }
    case 'move': return yes({ city: cityById(b.city).name })
    case 'will': return yes({})
    case 'invest': return action.amount > 0 ? yes({ amount: money(b.money.brokerage - a.money.brokerage) }) : { key: 'no', tone: 'plain', words: { amount: money(b.money.cash - a.money.cash) } }
    case 'save': return action.key !== 'brokerage' || a.money.save.brokerage === b.money.save.brokerage ? null : b.money.save.brokerage > 0 ? yes({ amount: money(budget(b).base * b.money.save.brokerage) }) : { key: 'no', tone: 'plain', words: {} }
    case 'withdraw401k': return yes({ amount: money(a.money.k401 - b.money.k401) }, 'plain')
    case 'withdrawRoth': return yes({ amount: money(a.money.roth - b.money.roth) }, 'plain')
    case 'prepay': { const l = a.money.loans.find(x => x.id === action.loanId)!; const n = a.money.cash - b.money.cash; return yes({ amount: money(n), loan: loanWord(l), saved: money(n * l.rate) }) }
    case 'payCard': { const n = a.money.card - b.money.card; return yes({ amount: money(n), saved: money(n * LOANS.card.rate) }) }
    case 'refinance': return yes({ loan: loanWord(a.money.loans.find(x => x.id === action.loanId)!), credit: whole(a.credit) })
    case 'bankruptcy': return yes({}, 'plain')
    case 'addGoal': return yes({ goal: goalName(b.money.goals.at(-1)!) })
    case 'inspect': {
      const real = action.listing.startsWith('h:') ? findHome(b, action.listing)! : findListing(b, action.listing)!
      const off = real.real.issue || real.condition - real.real.condition > 5 || ('accidents' in real && real.real.accidents > real.accidents)
      return off ? { key: 'bad', tone: 'bad', words: { thing: action.listing.startsWith('h:') ? 'house' : 'car' } } : { key: 'good', tone: 'good' }
    }
    case 'haggle': {
      const at = (l: Life) => (action.listing.startsWith('h:') ? findHome(l, action.listing) : findListing(l, action.listing))
      const [x, y] = [at(a)!, at(b)]
      if (!y) return { key: 'gone', tone: 'bad' }
      const words = { price: money(y.price), was: money(x.price) }
      if (y.price < x.price) return { key: 'yes', tone: 'good', words: { ...words, reason: `You saved ${money(x.price - y.price)}. That price is final.` } }
      return { key: 'no', tone: 'bad', words: { ...words, reason: 'You only get one try at it. You can still buy it for that, or walk.' } }
    }
    case 'do': return yes({ name: ACTIVITIES.list.find(x => x.id === action.id)!.name })
    case 'with': return yes({ name: ACTIVITIES.people.find(x => x.id === action.id)!.name })
    case 'askOut': return mateOf(b) ? yes({ who: name(action.who), wants: appeal(a, around(a).find(p => p.id === action.who)!).wants }) : no({ who: name(action.who) })
    case 'matchmaker': return yes()
    case 'moveIn': return yes({ who: firstName(mateOf(b)!) })
    case 'propose': { const p = mateOf(a)!; const words = { who: firstName(p), rel: whole(p.rel), need: String(LOVE.stages.propose) }; return mateOf(b)?.role === 'fiance' ? yes(words) : no(words, []) }
    case 'prenup': return b.love.prenup ? yes() : no({ who: firstName(mateOf(b)!) }, [])
    case 'wed': return yes({ who: firstName(mateOf(b)!) })
    case 'breakUp': return yes({ who: firstName(mateOf(a)!) }, 'bad')
    case 'divorce': return yes({ who: firstName(mateOf(a)!), reason: a.love.prenup ? 'The prenup decided the split: each of you keeps the share you earned.' : 'With no prenup, what you built since the wedding was split.' }, 'bad')
    case 'hopes': return b.love.hopes === action.value ? yes({ reason: action.value === 'yes' ? 'You are trying. The log tells you when there is news.' : action.value === 'open' ? 'If it happens, it happens.' : 'Not now. You can bring it up again whenever you like.' }, 'plain') : no({ who: firstName(mateOf(b)!) }, [])
    case 'clinic': { const words = { odds: pct(clinicView(a, action.kind).odds) }; return b.pending.length > a.pending.length ? yes(words) : no(words, []) }
    case 'adopt': return yes()
    case 'fund': {
      if (!action.every) return yes({ who: name(action.who), amount: money(a.money.cash - b.money.cash) })
      const p = b.people.find(x => x.id === action.who)
      return p?.kid?.save ? { key: 'every', tone: 'good', words: { who: name(action.who), amount: money(p.kid.save), covers: pct(planView(b, p).covers) } } : { key: 'no', tone: 'plain', words: { who: name(action.who) } }
    }
    default: return null
  }
}
/** What you are giving up and what you are getting, said straight. */
function rentReason(p: Place): string {
  const good = [p.safety > 72 ? 'a safe block' : '', p.commute < 22 ? 'a short trip to work' : '', p.condition > 78 ? 'a building in good shape' : ''].filter(Boolean)
  const bad = [p.safety < 42 ? 'a rough block' : '', p.commute > 46 ? `${p.commute} minutes each way` : '', p.condition < 42 ? 'a building nobody looks after' : '', p.mates > 1 ? 'one bathroom to share' : ''].filter(Boolean)
  const list = (l: string[]) => l.join(l.length > 2 ? ', ' : ' and ')
  return good.length && bad.length ? `You get ${list(good)}. You also get ${list(bad)}.` : bad.length ? `It is cheap for a reason: ${list(bad)}.` : good.length ? `You pay for ${list(good)}.` : 'Nothing about it is remarkable, and that is worth something.'
}
/** The log says "we" about you and someone else. A pop-up is talking to you. */
const told = (s: string) => s.replace(/(^|[.!?] )We /g, '$1The two of you ')
const cap = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())

/** Which of your stats tipped a story one way or the other. */
function tipped(a: Life, card: Life['pending'][number], option: string, line: string): string | undefined {
  const choice = findEvent(card.eventId)?.choices?.[Number(option)]
  if (!choice?.boost || choice.outcomes.length < 2) return undefined
  const best = Object.entries(choice.boost).map(([k, per]) => ({ k: k as StatKey, by: (a.stats[k as StatKey] - 50) * per! })).sort((x, y) => Math.abs(y.by) - Math.abs(x.by))[0]
  const won = line.startsWith(fill(choice.outcomes[0].text, card.ctx ?? {}).slice(0, 40))
  if (Math.abs(best.by) < 0.03 || (best.by > 0) !== won) return undefined
  return `Your ${STATS.find(s => s[0] === best.k)![1].toLowerCase()} of ${Math.round(a.stats[best.k])} ${won ? 'tipped it your way' : 'worked against you'}.`
}
/** What a career added up to, in one sentence. */
function proEnd(b: Life): string {
  const pro = b.sport.pro!
  return pro.seasons ? `${pro.seasons} season${pro.seasons === 1 ? '' : 's'} on a roster and ${money(pro.earned)} earned. The good life still costs what it costs, so look at your money page.` : 'You got closer than almost anybody. Everything you studied and saved still counts.'
}
function choiceResult(a: Life, b: Life, option: string): Result | null {
  const card = a.pending[0]
  const lines = b.log.slice(a.log.length)
  const pick = card.options.find(o => o.id === option)?.label ?? option
  const [x, y] = [a.career.job, b.career.job]
  const hired = !!y && (!x || x.employer !== y.employer || x.careerId !== y.careerId || (card.kind === 'offer' && !!a.career.part && !b.career.part))
  const paid = Math.round(b.money.cash - a.money.cash)
  const source = (text.sources as Record<string, string>)[card.eventId ?? ''] ?? card.title
  const proceeds = card.kind === 'event' && paid > 0 ? lines.find(e => e.proceeds)?.proceeds ?? [{ label: source, amount: paid }] : undefined
  const base = { pick, proceeds, story: lines.map(e => told(e.text)), changes: changesOf(a, b), needs: [], big: lines.find(e => e.big)?.big, ...(card.why ? { because: card.why } : {}) }
  // What came of it says more than "decided"
  const item = base.big?.kind === 'news' ? NEWS.items[base.big.id ?? ''] : undefined
  const make = (w: Words, tone: Tone, words: Record<string, string> = {}): Result => ({ ...base, tone, stamp: w.stamp, title: put(w.title, words), ...(w.why ? { why: put(w.why, words) } : {}), ...(w.stay ? { stay: w.stay } : {}) })
  if (card.kind === 'retireTalk') return make(CARDS.retireTalk[option === '0' ? 'now' : option === 'you' ? 'you' : 'later'], item ? item.tone : 'plain', { name: String(card.data!.name), age: String(Number(card.data!.age) + (Number(option) || 0)) })
  if (card.kind === 'interview') {
    // The next question, or the offer, already is the answer
    if (b.pending[0]?.said && b.pending[0].id !== a.pending[1]?.id) return null
    const said = b.career.room ?? ''
    if (card.data!.for === 'job') return make(CARDS.interview.lost, 'bad', { employer: cap(String(card.data!.who)), said })
    const up = !!x && !!y && y.level > x.level
    return make(CARDS.interview[up ? 'up' : 'promised' in b.memory.flags ? 'wait' : 'no'], up ? 'good' : 'plain', { title: up ? withArticle(y.title) : withArticle(String(card.data!.title)), said })
  }
  if (card.kind === 'bossOffer') return make(CARDS.bossOffer[option === 'no' ? 'no' : 'up'], option === 'no' ? 'plain' : 'good', { title: y ? withArticle(y.title) : '' })
  if (card.kind === 'leap') return make(CARDS.leap[option], option === 'no' ? 'plain' : 'good', { title: y ? withArticle(y.title) : '' })
  if (card.kind === 'star') return make(CARDS.star[option], option === 'no' ? 'plain' : 'good')
  if (card.kind === 'careTalk') return make(CARDS.careTalk[option], 'plain')
  if (card.kind === 'event') {
    const said = lines.find(e => e.pick)
    const fx = changesOf(a, b).filter(c => c.tone !== 'plain')
    const tone: Tone = said?.kind === 'good' || (fx.length > 0 && fx.every(c => c.tone === 'good')) ? 'good' : said?.kind === 'bad' || (fx.length > 0 && fx.every(c => c.tone === 'bad')) ? 'bad' : 'plain'
    return { ...base, tone, stamp: item?.stamp ?? '', title: card.title, why: tipped(a, card, option, said?.text ?? '') }
  }
  const employer = cap(y?.employer ?? '')
  if (card.kind === 'offer') {
    const offered = cap(String((card.data?.opening as { employer: string }).employer))
    const t = CARDS.offer
    return hired ? make(t[option === 'counter' ? 'counter' : 'yes'], 'good', { employer }) : make(t[option === 'no' ? 'no' : 'lost'], option === 'no' ? 'plain' : 'bad', { employer: offered })
  }
  if (card.kind === 'draft' || card.kind === 'market') {
    const pro = b.sport.pro!
    const was = a.sport.pro!
    const deal = pro.deal
    if (option === 'sign' && deal) return make(CARDS.draft.yes, 'good', { team: pro.team, years: String(deal.pays.length), total: money(sum(deal.pays)), safe: money(deal.safe) })
    const words = { team: pro.team, bar: whole(rulesOf(pro.league).bar), skill: whole(proSkill(b)), short: whole(Math.max(1, rulesOf(pro.league).bar - proSkill(b))), age: String(b.age), reason: pro.at === 'done' ? proEnd(b) : '',
      deal: deal ? `${deal.pays.length === 1 ? 'One year' : `${deal.pays.length} years`}, ${money(sum(deal.pays))}${deal.safe > 0 && deal.kind !== 'abroad' ? `, with ${money(deal.safe)} guaranteed` : ''}.` : '' }
    if (pro.at === 'done') return make(CARDS.market.quit, 'plain', words)
    if (option === 'camp' && pro.at !== 'team') return make(CARDS.market.cut, 'bad', words)
    if (pro.at === 'free') return make(CARDS.market.wait, 'plain', words)
    if (pro.at === 'farm') return make(CARDS.market.farm, 'plain', words)
    if (pro.at === 'abroad') return make(CARDS.market.abroad, 'plain', words)
    return make(CARDS.market[pro.team === was.team && was.at === 'team' ? 'stayed' : 'signed'], 'good', words)
  }
  if (card.kind === 'coach') return b.career.job && b.career.job !== a.career.job && option !== 'no' ? make(CARDS.coach.yes, 'good', { title: withArticle(b.career.job.title), employer: b.career.job.employer }) : make(CARDS.coach[b.career.job ? 'no' : 'wait'], 'plain', { employer: b.career.job?.employer ?? '' })
  if (card.kind === 'aero') return make(CARDS.aero[option], option === 'yes' || option === 'leave' || option === 'no' || option === 'later' ? 'plain' : 'good', { title: withArticle(b.career.job?.title ?? '') })
  if (card.kind === 'track') {
    const t = trackOf(b)
    if (b.career.training) return make(CARDS.track.training, 'good', trainingWords(b))
    return t ? make(CARDS.track.yes, 'good', { name: t.name, reason: `${trackWords(t)}.${climbs(t)}` }) : make(CARDS.track.none, 'plain')
  }
  if (card.kind === 'firstcar' && b.garage.length > a.garage.length) return make(CARDS.car as unknown as Words, 'good')
  if (card.kind === 'firm') return option === 'run' ? make(CARDS.firm.run, 'good', { firm: b.career.job!.employer, places: placesWord(firmOf(b)!), take: money(b.career.job!.pay) }) : make(CARDS.firm.sell, 'plain', { firm: b.setup.from!.firm!.firm.name })
  if (card.kind === 'firmCall') {
    const id = card.data?.firm as string | undefined ?? firmOf(a)!.id
    a = viewAs(a, id)
    const was = firmOf(a)!
    const now = allFirms(b).find(o => o.job.firm!.id === id)?.job.firm ?? null
    const bid = was.bids?.list.find(x => x.id === card.data?.bid)
    const sold = option === 'sell' && bid ? { proceeds: saleLines(a, bid.price, partOf(bid)) } : {}
    return { ...make(CARDS.firmCall[option === 'sell' && now ? 'part' : option], option === 'sell' ? 'good' : 'plain', { firm: was.name, mine: now ? pct(mineOf(now)) : '', take: now ? money(takeOf(now)) : '' }), ...sold }
  }
  if (card.kind === 'keepsake') {
    if (option === 'invest') return make(CARDS.keepsake.invest, 'good', { amount: money(b.money.brokerage - a.money.brokerage) })
    const home = b.homes.length > a.homes.length
    return option === 'sell' ? make(CARDS.keepsake.sell, 'plain') : make(CARDS.keepsake[home ? 'home' : 'car'], 'good', { name: home ? theHome(b.homes.at(-1)!.name) : carName(b.garage[0].modelId) })
  }
  if (card.kind === 'partner' && y && x && y.level > x.level) return make(CARDS.partner as unknown as Words, 'good')
  if (card.kind === 'master' && option !== 'no') return b.career.licenses.length > a.career.licenses.length ? make(CARDS.exam.yes, 'good') : make(CARDS.exam.no, 'bad')
  if (b.edu.current && !a.edu.current) return make(CARDS.school as unknown as Words, 'good', { school: b.edu.current.schoolName })
  if (hired) return make(CARDS.job as unknown as Words, 'good', { employer })
  if (item) return { ...base, tone: item.tone, stamp: item.stamp, title: base.big!.head }
  return make(CARDS.other as unknown as Words, lines.some(e => e.kind === 'good') ? 'good' : lines.some(e => e.kind === 'bad') ? 'bad' : 'plain', { title: card.title })
}

/** Tapping what is already true changes nothing, so there is nothing to answer. */
const same = (a: Life, b: Life, action: Action) => (action.t === 'move' && a.city === b.city) || (action.t === 'housing' && a.housing === action.value) || (action.t === 'premed' && !!a.edu.premed === !!b.edu.premed) || (action.t === 'path' && a.edu.path === b.edu.path) || (action.t === 'changeMajor' && a.edu.current?.major === b.edu.current?.major) || (action.t === 'hopes' && a.love.hopes === action.value)
/** What to show after a decision. Null when the next card already is the answer, or when it was only a setting. */
export function resultOf(a: Life, b: Life, action: Action): Result | null {
  if (action.t === 'age' || b.dead) return null
  if (action.t === 'choose') {
    const r = a.pending.length ? choiceResult(a, b, action.option) : null
    // "Get a job" is answered by the card with the jobs on it
    return r && (r.story.length || r.changes.length) ? r : null
  }
  const v = same(a, b, action) ? null : verdict(a, b, action)
  if (!v) return null
  const w = v.key === 'firm' ? ACTIONS.applyJob.yes : ACTIONS[action.t]?.[v.key]
  if (!w) return null
  const lines = b.log.slice(a.log.length)
  const words = v.words ?? {}
  const gig = action.t === 'do' ? ACTIVITIES.list.find(g => g.id === action.id && g.menu === 'gig') : undefined
  const cost = gig ? activityCost(a, gig) : 0
  const proceeds = gig ? [{ label: gig.name, amount: Math.round(b.money.cash - a.money.cash) + cost },
    ...(cost ? [{ label: 'Expenses', amount: -cost }] : [])] : undefined
  return {
    proceeds: v.sale ?? proceeds, tone: v.tone ?? 'plain', stamp: put(w.stamp, words), title: put(w.title, words), story: lines.map(e => told(e.text)), ...(w.why ? { why: put(w.why, words) } : {}), changes: changesOf(a, b, firmAt(action)), needs: v.needs ?? [],
    big: lines.find(e => e.big)?.big, ...(w.stay ? { stay: w.stay } : {}), ...(w.lead ? { lead: true } : {}), ...(w.next ? { next: { page: w.next[0], label: w.next[1] } } : {}),
  }
}
/** Something that happened to you, at one place in the log. */
export function newsOf(life: Life, at: number): Result {
  const e = life.log[at]
  const big = e.big!
  const item = NEWS.items[big.id ?? '']
  return {
    tone: item?.tone ?? 'plain', stamp: item?.stamp ?? '', title: big.head, story: life.log.slice(at, at + 1 + (big.more ?? 0)).map(x => told(x.text)), changes: [], needs: [], big, ...(big.rows ? { proceeds: big.rows } : {}),
    ...(e.why ? { because: e.why } : {}), ...(item?.next && life.age >= 16 ? { next: { page: item.next[0], label: item.next[1] } } : {}),
  }
}
/** Something the rules would not let through. It still gets a straight answer. */
export function refusal(life: Life, action: Action, error: string): Result {
  // The rule that stopped you says it best, unless it was a checklist
  const needs = /needed, you have/.test(error) ? missing(life, action) : []
  return { tone: 'bad', stamp: text.refused.stamp, title: text.refused.title, story: needs.length ? [] : [error], changes: [], needs, stay: ACTIONS[action.t]?.no?.stay ?? text.refused.stay, blocked: true }
}

/** One line for a switch or a slider: what it is set to and where that takes you. Null when it was a decision. */
export function settingLine(b: Life, action: Action): string | null {
  if (firmAt(action)) b = viewAs(b, firmAt(action))
  const s = SET as Record<string, string>
  const say = (key: string, words: Record<string, string> = {}) => put(s[key], words)
  const gpa = () => gradeTarget(b).toFixed(2)
  switch (action.t) {
    case 'effort': { const e = effortOf(b); return e ? say(b.career.job!.firm ? 'effortOwner' : 'effort', { label: e.label, hours: String(e.hours), perf: whole(perfTarget(b)) }) : say('effortIdle') }
    case 'firmStaff': { const f = firmOf(b)!; return say('firmStaff', { label: staffing(f).label, take: money(takeOf(f)), staff: String(teamOf(f)) }) }
    case 'firmHabit': { const f = firmOf(b)!; const h = FIRMS.habits.find(x => x.id === action.id)!; return say(action.on ? 'firmHabitOn' : 'firmHabitOff', { label: h.label, cost: money(Math.round(habitCost(f, [h]) / 100) * 100) }) }
    case 'firmBids': { const n = firmOf(b)?.bids?.list.length ?? 0; return say('firmBids', { n: n === 1 ? 'One offer came in' : `${n} offers came in` }) }
    case 'firmPush': return say('firmPush', { line: b.log.at(-1)!.text })
    case 'firmKeep': { const f = firmOf(b)!; return say(f.keep === 'home' ? 'firmHome' : 'firmKeep', { label: keeping(f).label, share: `${Math.round(keeping(f).share * 100)}%`, amount: money(Math.round(takeOf(f) * keeping(f).share / 1000) * 1000) }) }
    case 'firmCover': { const c = coverOf(firmOf(b)!); return say('firmCover', { label: c.label === 'None' ? 'No' : c.label, detail: c.detail }) }
    case 'contact': case 'recruit': case 'staffer': case 'firmHands': case 'deal': case 'startFund': case 'raiseFund': case 'partnerIn': case 'partnerOut': case 'putIn': return b.log.at(-1)!.text
    case 'hireCpa': return say('hireCpa', { line: b.log.at(-1)!.text })
    case 'firmMain': return put(SEVERAL.main, { firm: firmOf(b)!.name })
    case 'firmMove': return b.log.at(-1)!.text
    case 'dating': return say(action.on ? 'datingOn' : 'datingOff')
    case 'study': return say('study', { label: { slack: 'Slacking off', coast: 'Coasting', hard: 'Studying hard' }[action.value], gpa: gpa() })
    case 'tutor': return say(action.value ? 'tutorOn' : 'tutorOff', { gpa: gpa() })
    case 'partJob': case 'hours': return b.career.part ? say('partHours', { hours: String(balance(b).school.jobHours[b.edu.hours]), pay: money(partPay(b)) }) : say('partNone')
    case 'lifestyle': { const free = freeCash(b); return say(free >= 0 ? 'lifestyle' : afford(b).level === 'calm' ? 'lifestyleSaved' : 'lifestyleShort', { label: action.value === 'star' ? 'The star life' : cap(action.value), free: money(Math.abs(free)) }) }
    case 'club': return action.value ? say('clubOn', { label: inline(clubById(action.value).name), hours: String(clubById(action.value).hours) }) : say('clubOff')
    case 'crowd': return say('crowd', { label: inline(crowdOf(b)?.name ?? ''), pop: whole(popTarget(b)) })
    case 'teamWork': if (active(b)) return say('proWork', { label: SPORTS.work.find(w => w.id === action.value)!.name, skill: whole(proNext(b)) }); return say('teamWork', { label: SPORTS.work.find(w => w.id === action.value)!.name, hours: String(teamHours(b)), skill: whole(skillNext(b)), gpa: gpa() })
    case 'teamExtra': return say(action.on ? 'teamExtraOn' : 'teamExtraOff', { label: inline(SPORTS.extras.find(e => e.id === action.id)?.name ?? ''), skill: whole(skillNext(b)) })
    case 'coach': { if (action.what === 'call') return null; const o = planOptions(b, action.what).find(x => x.id === action.id); return o ? say('coach', { label: o.name, detail: o.detail }) : null }
    case 'proFocus': return say(action.on ? 'proFocusOn' : 'proFocusOff', { label: inline(PROS.focus.list.find(f => f.id === action.id)?.name ?? ''), skill: whole(proNext(b)) })
    case 'playHurt': return say(action.value ? 'playHurtOn' : 'playHurtOff')
    case 'winter': return say(action.value ? 'winterOn' : 'winterOff')
    case 'agent': return action.id === 'self' ? say('agentSelf') : say('agent', { label: PROS.agents.find(x => x.id === action.id)!.name, fee: `${(rulesOf(b.sport.pro!.league).fee[action.id] * 100).toFixed(1).replace('.0', '')}%` })
    case 'adviser': return say(action.id === 'none' ? 'adviserNone' : action.id === 'planner' ? 'adviserPlanner' : action.id === 'seller' ? 'adviserSeller' : 'adviserFriend')
    case 'stayOn': return say(action.value ? 'stayOn' : 'stayOff')
    case 'internTarget': return say('internTarget', { label: internLabel(b, action.value) ?? { banking: 'a banking internship', accounting: 'an accounting internship', finance: 'a finance internship', teaching: 'a classroom to student teach in', aerospace: 'an aerospace internship', coop: 'an aerospace co-op' }[action.value] ?? 'an internship in your field' })
    case 'raise': { const p = b.people.find(x => x.id === action.who); return p ? say('raise', { who: firstName(p), label: { easy: 'an easygoing hand', steady: 'a steady hand', push: 'a push' }[action.value] }) : null }
    case 'studyTest': return action.value ? say('studyTestOn', { label: testInfo(action.value as 'lsat').name }) : say('studyTestOff')
    case 'studyMcat': return action.value ? say('studyTestOn', { label: 'MCAT' }) : say('studyTestOff')
    case 'cpaPlan': return action.sections.length && action.study !== 'none' ? say('cpaPlan', { label: action.sections.join(' and ') }) : say('cpaNone')
    case 'extraCover': return say(action.value ? 'extraCoverOn' : 'extraCoverOff')
    case 'freeTime': return say('freeTime', { label: { people: 'people', fitness: 'fitness', learning: 'learning', rest: 'rest' }[action.value] })
    case 'save': return action.key === 'roth' && action.value > 0 ? say('roth', { amount: pct(action.value) }) : say(action.value > 0 ? 'save' : 'saveOff', { label: { k401: '401(k)', roth: 'Roth', brokerage: 'brokerage' }[action.key], amount: pct(action.value) })
    case 'mix': return say('mix', { label: action.value })
    case 'studentPlan': return say('studentPlan', { label: { auto: 'automatic', standard: 'standard', income: 'income-based' }[action.value] })
    case 'insured': return say(action.value ? 'insuredOn' : 'insuredOff')
    case 'homeCare': { const h = b.homes.find(x => x.id === action.homeId); return h ? say('homeCare', { home: theHome(h.name), label: { full: 'keep it up', basic: 'the basics', skip: 'nothing for now' }[action.value] }) : null }
    case 'carCare': { const c = b.garage.find(x => x.id === action.carId); return c ? say('carCare', { car: carName(c.modelId), label: { full: 'by the book', basic: 'oil and hope', skip: 'none' }[action.value] }) : null }
    case 'carCoverage': { const c = b.garage.find(x => x.id === action.carId); return c ? say('carCoverage', { car: carName(c.modelId), label: action.value === 'full' ? 'full' : 'liability only' }) : null }
    case 'dropGoal': return say('dropGoal')
    default: return null
  }
}
