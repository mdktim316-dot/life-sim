// Aerospace: who hires and what they call you, the program you work on, engineering judgment, the clearance and the stock. The numbers and words are in aero.json.
import { AERO, careerById, cityById, trackById, type AeroEmployer, type CareerDef } from '../data'
import type { Aero, AeroKind, AeroProgram, Fx, Job, Life, Opening, PendingOption } from '../types'
import { band, big, bump, clamp, fresh, inline, money, news, regret, round, say, tell, uid, win, eduRank, withArticle } from '../util'
import { stream, hash, Rng } from '../rng'
import { currentGpa, collegeDegree, isAero } from '../cond'
import { atLeast, gpaText, judge as rule, missingLine, must, whole, type Need, type Standing } from '../req'
import { bestLevel, entryStanding } from '../standing'
import { endJob, jobTitle, makeOpening, payBand, takeJob } from '../systems/career'

type Words = Record<string, string>
type Path = 'aerospace' | 'aerospace_mgmt'
export { isAero }
/** Fills in the blanks and starts every sentence with a capital. */
const put = (text: string, w: Words) => text.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? k).replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
const line = (life: Life, rng: Rng, list: string[], w: Words) => put(fresh(life, rng, list), w)
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
const yearsWord = (n: number) => `${NUMBERS[n] ?? n} year${n === 1 ? '' : 's'}`

// ---- Employers, titles and pay ----
export const employerOf = (name: string): AeroEmployer => AERO.employers.find(e => e.name && (e.name === name || (e.centers && name.startsWith(`${e.name} `)))) ?? AERO.employers.find(e => e.id === 'startup')!
const kindOfPool = (pool: string): AeroKind | null => (pool.startsWith('aero_') ? pool.slice(5) as AeroKind : null)
/** What sort of employer you work for. Null when the job is not in aerospace. */
export const aeroKind = (life: Life): AeroKind | null => (life.career.job ? kindOfPool(life.career.job.pool) : null)
/** One step at one employer. level is what a job stores: the place on the technical ladder, or the row of aerospace_mgmt. from is what it takes to stand there, in years or in rows. */
export interface AeroStep { level: number; title: string | string[]; pay: number[]; years: number; from: number }
export function stepsOf(e: AeroEmployer, careerId: string): AeroStep[] {
  if (careerId !== 'aerospace') return e.lead.map(x => ({ level: x.rung, title: x.title, pay: x.pay, years: x.years, from: x.rung }))
  let from = 0
  return e.ladder.map((x, level) => ({ level, title: x.title, pay: x.pay, years: x.years, from: (from += level ? e.ladder[level - 1].years : 0) }))
}
/** The last step an employer has. */
export const topStep = (e: AeroEmployer, careerId: string) => stepsOf(e, careerId).at(-1)!.level
export const stepAt = (e: AeroEmployer, careerId: string, level: number) => stepsOf(e, careerId).find(s => s.level === level)
/** The next step at the place you work. Null on the last one. */
export const stepAfter = (e: AeroEmployer, careerId: string, level: number) => stepsOf(e, careerId).find(s => s.level > level) ?? null
/** What a stranger needs for each row of the plain ladder, in years. Every company's steps are measured against it. */
const STARTS = careerById('aerospace').levels.map((_, i, all) => all.slice(0, i).reduce((n, l) => n + l.minYears, 0))
/** The row of rules in jobs.json that goes with a step here. The words differ and so does the count, so it goes by the years. */
export function ruleRow(e: AeroEmployer, careerId: string, level: number): number {
  if (careerId !== 'aerospace') return level
  const from = stepAt(e, careerId, level)?.from ?? 0
  return Math.max(0, STARTS.findLastIndex(y => y <= from))
}
/** What the job you have says you are worth: the years your step takes, plus the ones you have put into it. */
function jobWorth(life: Life, careerId: string): number | null {
  const job = life.career.job
  if (job?.careerId !== careerId) return null
  const s = stepAt(employerOf(job.employer), careerId, job.level)
  return !s ? null : careerId === 'aerospace' ? s.from + Math.min(job.yearsAtLevel, s.years - 1) : s.from
}
/** Where somebody worth this much stands at another company. */
export function landAt(e: AeroEmployer, careerId: string, worth: number): AeroStep {
  const all = stepsOf(e, careerId)
  return all.findLast(s => s.from <= worth) ?? all[0]
}
export const worthOfRow = (careerId: string, row: number) => (careerId === 'aerospace' ? STARTS[row] : row)
/** Your record next to what this step takes. Doing the work already counts, and so does everything the plain ladder asks a stranger for. */
export function aeroStanding(life: Life, o: { careerId: string; level: number; employer?: string }): Standing {
  const def = careerById(o.careerId)
  if (!o.employer) return entryStanding(life, def, o.level)
  const e = employerOf(o.employer)
  const mine = jobWorth(life, o.careerId)
  if (mine !== null && o.level <= landAt(e, o.careerId, mine).level) return rule([must('Experience', true, 'You do this work now', undefined, 'Done it before')])
  const best = bestLevel(life, def)
  if (o.level <= landAt(e, o.careerId, worthOfRow(o.careerId, best.level)).level) return best.standing
  return entryStanding(life, def, ruleRow(e, o.careerId, o.level))
}
const oneOf = (life: Life, t: string | string[]) => (Array.isArray(t) ? t[life.career.aero?.chief === 'director' ? 1 : 0] : t)
/** Nobody has a ladder of their own until they work somewhere, so the plain titles stand in. */
export function aeroTitle(life: Life, careerId: string, level: number, employer?: string): string {
  const job = life.career.job
  const name = employer ?? (job && isAero(job.careerId) ? job.employer : null)
  const step = name ? stepAt(employerOf(name), careerId, level) : null
  return step ? oneOf(life, step.title) : careerById(careerId).levels[level].title
}
export function aeroRow(life: Life, careerId: string, level: number, employer?: string): number[] {
  const job = life.career.job
  const name = employer ?? (job && isAero(job.careerId) ? job.employer : null)
  if (!name) return careerById(careerId).levels[level].pay
  const e = employerOf(name)
  const kind = AERO.kinds[e.kind]
  const row = (stepAt(e, careerId, level) ?? landAt(e, careerId, level)).pay
  const cleared = kind.clearPay && life.career.aero?.clear.state === 'held' ? 1 + kind.clearPay : 1
  return row.map(p => p * cleared * (careerId === 'aerospace_mgmt' && level === CHIEF && life.career.aero?.chief === 'director' ? 1.04 : 1))
}
/** The row of the management ladder where one job becomes two. */
const CHIEF = 4
/** Why they put you where they put you, in one line. Nothing to say when the company stays the same. */
export function titleNote(life: Life, o: Pick<Opening, 'careerId' | 'level' | 'employer' | 'title'>, old: Pick<Job, 'careerId' | 'level' | 'employer' | 'title'> & { yearsAtLevel?: number } | null = life.career.job): string {
  if (!isAero(o.careerId) || old?.employer === o.employer) return ''
  const m = AERO.meaning
  const all = stepsOf(employerOf(o.employer), o.careerId)
  const at = all.findIndex(s => s.level === o.level)
  if (at < 0) return ''
  const w: Words = { title: o.title.replace(/, .*/, m => (/GS|Level|SES|\d/.test(m) ? m : '')), employer: o.employer, k: String(at + 1), all: String(all.length) }
  if (o.careerId !== 'aerospace') return put(m.seat, w)
  if (!at) return put(m.first, w)
  const from = old?.careerId === 'aerospace' ? stepAt(employerOf(old.employer), 'aerospace', old.level) : null
  const worth = Math.max(all[at].from, from ? from.from + Math.min(old!.yearsAtLevel ?? 0, from.years - 1) : 0)
  return put(m.fits, { ...w, n: yearsWord(worth) })
}

/** What to go by when somebody who hires looks at you. level is a step where you work now, or a row of the plain ladder when you work somewhere else. */
function worthFor(life: Life, careerId: string, level: number): number {
  const mine = jobWorth(life, careerId)
  if (mine === null) return worthOfRow(careerId, level)
  const job = life.career.job!
  return level > job.level ? stepAfter(employerOf(job.employer), careerId, job.level)?.from ?? mine : mine
}
/** Somebody who is hiring. Close to home seven times in ten, when there is anything close to home. */
function placeFor(life: Life, def: CareerDef, level: number, rng: Rng, kind?: AeroKind, only?: AeroEmployer) {
  // Nor the one that just let you go
  const last = life.career.history.at(-1)
  const here = life.career.job?.employer ?? (last?.to === life.age ? last.employer : undefined)
  const pool = def.pools.find(p => p.pool === `aero_${only?.kind ?? kind}`) ?? rng.weighted(def.pools, p => p.weight)
  const every = AERO.employers.filter(e => e.kind === kindOfPool(pool.pool))
  // The only one of its type may be the one you just left. Then it is there or nowhere
  const away = every.filter(e => !here || employerOf(here) !== e || !e.name)
  const list = only ? [only] : away.length ? away : every
  const near = list.filter(e => e.cities.includes(life.city))
  const e = near.length && rng.chance(0.7) ? rng.pick(near) : rng.pick(list)
  const city = e.cities.includes(life.city) ? life.city : rng.pick(e.cities)
  return { pool, city, level: landAt(e, def.id, worthFor(life, def.id, level)).level, employer: e.centers ? `${e.name} ${e.centers[city]}` : e.name || rng.pick(AERO.startups.filter(s => s !== here)) }
}
export const aeroSpot = placeFor
/** Every company in the field, each at the step that fits you there, so picking one is a type and then a name. */
export function aeroOpenings(life: Life, def: CareerDef, rng: Rng): Opening[] {
  const job = life.career.job
  const same = job?.careerId === def.id
  const best = bestLevel(life, def)
  if (best.standing.status === 'no' && !same) return []
  const mine = same ? jobWorth(life, def.id)! : -1
  const worth = Math.max(best.standing.status === 'no' ? 0 : worthOfRow(def.id, best.level), mine)
  return AERO.employers.filter(e => !job || !isAero(job.careerId) || !e.name || employerOf(job.employer) !== e).map(e => {
    const spot = placeFor(life, def, 0, rng, undefined, e)
    return makeOpening(life, def, 0, rng, null, undefined, { ...spot, level: landAt(e, def.id, worth).level })
  })
}
export const hands = (life: Life) => (life.memory.flags.aero_hands ?? 0) + (life.edu.internships.includes('aerospace') ? 1 : 0)
const grown = (life: Life) => (life.career.exp.aerospace ?? 0) >= 2 || (life.career.exp.engineering ?? 0) >= 3 || life.edu.degrees.some(d => ['aero_ms', 'aero_phd'].includes(d.schoolType))
/** What this sort of employer asks for on top of the job itself. */
export function aeroNeeds(life: Life, o: Pick<Opening, 'careerId' | 'level'> & { pool?: string }): Need[] {
  const kind = isAero(o.careerId) && o.pool ? kindOfPool(o.pool) : null
  if (!kind) return []
  const k = AERO.kinds[kind]
  const out: Need[] = []
  if (!grown(life)) {
    if (k.gpa) out.push(atLeast('GPA', k.gpa, currentGpa(life), 0.12, gpaText, 'After two years in the field nobody asks.'))
    if (k.hands) out.push(must('Hands-on work', hands(life) > 0, hands(life) ? `${hands(life)} year${hands(life) === 1 ? '' : 's'}` : 'None yet', 'A rocket team, Design/Build/Fly, a wind tunnel lab, an internship or a co-op.', 'At least a year'))
  }
  if (needsClear(kind, o.careerId, o.level)) {
    const state = life.career.aero?.clear.state ?? 'none'
    const bad = clearIssues(life)
    out.push(must('Security clearance', state === 'held' || (state !== 'denied' && !bad.length), state === 'held' ? 'Yes' : bad.length ? `Held up by ${bad[0]}` : 'None yet, and nothing in the way', 'They will sponsor you if nothing on the form gets in the way.', 'Yes, or able to get one'))
  }
  return out
}
const needsClear = (kind: AeroKind, careerId: string, level: number) => AERO.kinds[kind].clear !== null && (careerId === 'aerospace' ? level >= AERO.kinds[kind].clear! : careerId === 'aerospace_mgmt' && level >= 2)
/** The part of a promotion that is about where you work. */
export function promoNeeds(life: Life, level: number): Need[] {
  const job = life.career.job!
  const kind = kindOfPool(job.pool)
  if (!kind || !isAero(job.careerId) || !needsClear(kind, job.careerId, level)) return []
  const state = life.career.aero?.clear.state ?? 'none'
  return [must('Security clearance', state === 'held', { none: 'None', waiting: 'Still waiting', held: 'Yes', review: 'Under review', denied: 'Denied', lapsed: 'Lapsed' }[state], state === 'none' || state === 'lapsed' ? 'Apply for one on your aerospace page.' : 'The work above this step is behind the locked door.')]
}
/** Where this employer's ladder stops, in words, when you are standing on the last step. */
export function ladderEnd(life: Life): string | null {
  const job = life.career.job
  if (job?.careerId !== 'aerospace' || job.level < topStep(employerOf(job.employer), 'aerospace')) return null
  return job.level < 7 ? put(AERO.meaning.top, { employer: job.employer, title: job.title }) : null
}

// ---- Starting and leaving ----
const newAero = (life: Life): Aero => {
  const j = AERO.judge
  const has = (id: string) => life.edu.degrees.some(d => d.schoolType === id)
  return {
    judge: clamp(j.start + Math.min(3, hands(life)) * j.hands + (has('aero_ms') ? j.ms : 0) + (has('aero_phd') ? j.phd : 0) + Math.min(10, life.career.exp.engineering ?? 0) * j.grow, 0, 75),
    program: null, clear: { state: 'none', since: life.turn, until: life.turn, lied: false, issue: '' }, stock: [], step: 0, away: 0, school: null, chief: null, flights: 0, missions: 0,
  }
}
/** The better you already are, the less one more good call teaches you. A bad one costs the same at any age. */
const learn = (a: Aero, by: number) => { a.judge = clamp(a.judge + (by > 0 ? by * clamp((100 - a.judge) / AERO.judge.room, 0.08, 1) : by), 0, 100) }
export const aeroOf = (life: Life): Aero => (life.career.aero ??= newAero(life))
/** The first day at an aerospace job: a program, some stock, and a form if they need one. */
export function joinAero(life: Life, old: Pick<Job, 'careerId' | 'level' | 'employer' | 'title'> | null, quiet = false) {
  const job = life.career.job!
  const a = aeroOf(life)
  const e = employerOf(job.employer)
  const rng = stream(life, 'aerojoin', life.count)
  // The best step you have held, in this company's words
  const was = old && isAero(old.careerId) ? employerOf(old.employer) : null
  const before = was && was !== e ? landAt(e, 'aerospace', stepAt(was, 'aerospace', Math.min(a.step, topStep(was, 'aerospace')))!.from).level : Math.min(a.step, topStep(e, 'aerospace'))
  a.step = job.careerId === 'aerospace' ? Math.max(was ? before : 0, job.level) : before
  if (!quiet) {
    const note = titleNote(life, job, old)
    if (note) say(life, 'work', note)
  }
  newProgram(life, rng, quiet ? 'quiet' : 'join')
  if (e.stock && !a.stock.some(s => s.employer === job.employer)) a.stock.push({ employer: job.employer, value: 0, window: false, flew: false })
  if (!quiet && e.kind === 'defense' && ['none', 'lapsed'].includes(a.clear.state)) clearCard(life)
  if (e.kind === 'defense' && a.clear.state === 'held') a.clear.until = life.turn
}
export function leaveAero(life: Life) {
  const a = life.career.aero
  if (!a) return
  a.program = null
  a.chief = null
}

// ---- The program ----
export const buildOf = (p: Pick<AeroProgram, 'build'>) => AERO.builds[p.build]
export const stageOf = (p: Pick<AeroProgram, 'stage'>) => AERO.stages[p.stage]
export const paceOf = (life: Life, stage: number): number => {
  const e = employerOf(life.career.job?.employer ?? '')
  return (e.pace ?? AERO.kinds[e.kind].pace)[stage]
}
export const gateName = (p: AeroProgram) => stageOf(p).gate.replace('{test}', buildOf(p).test).replace('{fly}', buildOf(p).fly)
/** The review, test or flight comes next year. */
export const gateSoon = (life: Life) => { const p = life.career.aero?.program; return !!p && p.stage < 5 && p.years >= paceOf(life, p.stage) - 1 }
export function gateOdds(life: Life): number {
  const { judge, program } = life.career.aero!
  const o = AERO.judge.odds
  return clamp(o.base + (program!.health - 50) * o.health + (judge - 50) * o.judge + (life.career.perf - 60) * o.perf, o.least, o.most)
}
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)
export function newProgram(life: Life, rng: Rng, how: 'join' | 'next' | 'quiet' = 'next') {
  const a = aeroOf(life)
  const e = employerOf(life.career.job!.employer)
  const flags = life.memory.flags
  const n = flags.aero_n = (flags.aero_n ?? -1) + 1
  const names = new Rng(hash(`${life.seed}|programs`)).shuffle(AERO.programs)
  const build = rng.pick(e.types)
  // Somebody new usually lands in the middle of something
  const stage = how === 'next' ? 0 : rng.weighted([0, 1, 2, 3], s => [35, 30, 25, 10][s])
  a.program = { name: names[n % names.length], what: rng.pick((AERO.what[e.id] ?? AERO.what[e.kind])[build]!), build, stage, years: 0, health: 60 + rng.int(-8, 8), since: life.age, own: 0 }
  if (how !== 'quiet') say(life, 'work', line(life, rng, AERO.lines.start, { program: a.program.name, what: a.program.what, stage: lower(stageOf(a.program).name) }))
}
/** In the middle of the story about the warehouse: that rocket is the program until it flies, and the company lasts at least as long. */
const inWarehouse = (life: Life) => aeroKind(life) === 'startup' && life.memory.scheduled.some(s => /^aero_leave_[234]$/.test(s.event) && s.ctx?.startup === life.career.job?.employer)
function programYear(life: Life, a: Aero, rng: Rng) {
  const p = a.program
  if (!p) return newProgram(life, rng)
  const job = life.career.job!
  const j = AERO.judge
  const madeup = !!AERO.kinds[employerOf(job.employer).kind].madeup
  p.years++
  p.own++
  // A rocket startup you left everything for writes its own first launch
  if (inWarehouse(life)) { p.years = 0; return }
  p.health = clamp(p.health + (a.judge - 50) * j.drift.judge + (life.career.perf - 60) * j.drift.perf + rng.normal(0, 3), 0, 100)
  if (p.years < paceOf(life, p.stage)) return
  const b = buildOf(p)
  const w: Words = { program: p.name, what: p.what, gate: gateName(p), next: lower(AERO.stages[Math.min(5, p.stage + 1)].name), flew: b.flew, scrub: b.scrub, years: yearsWord(p.own), when: rng.pick(AERO.say.when) }
  if (p.stage === 5) {
    say(life, 'work', line(life, rng, AERO.lines.end, w))
    a.program = null
    return
  }
  const odds = gateOdds(life)
  const stage = AERO.stages[p.stage].id
  if (rng.chance(odds)) {
    p.stage++
    p.years = 0
    p.health = clamp(p.health - 6, 30, 100)
    if (stage !== 'flight') {
      tell(life, 3, 'good', line(life, rng, stage === 'build' ? AERO.lines.test : AERO.lines.pass, w))
      bump(life, 'happiness', 2)
      return
    }
    a.flights++
    learn(a, j.flew)
    tell(life, 1, 'good', line(life, rng, AERO.lines.flew, w))
    news(life, 'aeroFlew', { program: p.name })
    win(life, `The ${p.name} ${b.flew}`, 60)
    bump(life, 'happiness', 9)
    bump(life, 'reputation', 5)
    const s = a.stock.find(x => x.employer === job.employer)
    if (s) s.flew = true
    return
  }
  // Another year to fix it, and it is better for the year
  p.years = paceOf(life, p.stage) - 1
  p.health = clamp(p.health + 12, 0, 100)
  bump(life, 'stress', 4)
  bump(life, 'happiness', -3)
  if (stage === 'flight' && madeup && rng.chance(j.lost)) {
    tell(life, 1, 'bad', line(life, rng, AERO.lines.lost, w))
    news(life, 'aeroLost', { program: p.name })
    p.stage = 3
    p.years = 0
    p.health = 45
    life.memory.flags.aero_lost = life.turn
    if (!life.memory.scheduled.some(x => x.event === 'aero_fishbone')) life.memory.scheduled.push({ event: 'aero_fishbone', turn: life.turn, ctx: { program: p.name } })
    bump(life, 'happiness', -7)
    return
  }
  tell(life, 3, 'bad', line(life, rng, stage === 'flight' ? AERO.lines.scrub : stage === 'build' ? AERO.lines.testFail : AERO.lines.fail, w))
}

// ---- The clearance ----
/** What an investigator would stop on, in the words the letter uses. */
export function clearIssues(life: Life): string[] {
  const c = AERO.clear
  const m = life.money
  const owed = m.card + m.loans.filter(l => l.kind === 'personal' || l.kind === 'medical').reduce((n, l) => n + l.balance, 0)
  const pay = life.career.job?.pay ?? 0
  const out: string[] = []
  if (owed > Math.max(8000, pay * c.debt)) out.push('unpaid debt')
  if (life.credit < c.credit) out.push('bad credit')
  if (m.bankruptAge !== null && life.age - m.bankruptAge < c.broke) out.push('the bankruptcy')
  if ('record' in life.memory.flags) out.push('an arrest')
  if ('aero_caught' in life.memory.flags) out.push('the last form')
  return out
}
/** The same thing as a checklist, for the page and the card. */
export function clearStanding(life: Life): Standing {
  const c = AERO.clear
  const m = life.money
  const owed = m.card + m.loans.filter(l => l.kind === 'personal' || l.kind === 'medical').reduce((n, l) => n + l.balance, 0)
  const most = Math.max(8000, (life.career.job?.pay ?? 0) * c.debt)
  const since = m.bankruptAge === null ? null : life.age - m.bankruptAge
  const out = [
    must('Cards and personal loans', owed <= most, money(owed), 'A quarter of a year’s pay is where they start asking.', `Under ${money(round(most, 100))}`),
    atLeast('Credit score', c.credit, life.credit, 0, whole, 'Paying everything on time raises it.'),
    must('Bankruptcy', since === null || since >= c.broke, since === null ? 'None' : `${since} year${since === 1 ? '' : 's'} ago`, undefined, `None in ${c.broke} years`),
    must('Arrests', !('record' in life.memory.flags), 'record' in life.memory.flags ? 'One on file' : 'None', undefined, 'None'),
  ]
  if ('aero_caught' in life.memory.flags) out.push(must('Honest forms', false, 'One was not', 'It stays in the file.'))
  return rule(out)
}
export const CLEAR_WORDS: Record<string, string> = { none: 'None', waiting: 'Waiting', held: 'Cleared', review: 'Under review', denied: 'Denied', lapsed: 'Lapsed' }
export function clearCard(life: Life) {
  if (life.pending.some(p => p.kind === 'aero' && p.data?.what === 'clear')) return
  const c = AERO.cards.clear as Words
  const bad = clearIssues(life)
  const issue = list(bad)
  const options: PendingOption[] = [{ id: 'yes', label: c.yes, detail: c.yesNote }]
  if (bad.length) options.push({ id: 'leave', label: put(c.leave, { issue }), detail: c.leaveNote })
  options.push({ id: 'no', label: c.no, detail: c.noNote })
  life.memory.flags.aero_form = life.turn
  life.pending.push({ id: uid(life, 'p'), kind: 'aero', title: c.title, text: `${put(c.text, { company: life.career.job!.employer })} ${bad.length ? put(c.found, { issue }) : c.clean}`, options, data: { what: 'clear' } })
}
const list = (l: string[]) => l.join(', ').replace(/, ([^,]*)$/, ' and $1')
function clearYear(life: Life, a: Aero, rng: Rng) {
  const c = AERO.clear
  const cl = a.clear
  const bad = clearIssues(life)
  const w: Words = { issue: bad[0] ?? cl.issue }
  const deny = (years: number, lines: string[]) => {
    cl.state = 'denied'
    cl.until = life.turn + years
    tell(life, 2, 'bad', line(life, rng, lines, w))
    news(life, 'aeroDenied')
    regret(life, 'Lost out on a security clearance', 30)
    bump(life, 'happiness', -7)
  }
  const odds = bad.length === 0 ? 1 : bad.length === 1 ? c.odds.one : c.odds.two
  const defense = aeroKind(life) === 'defense'
  if (cl.state === 'waiting' && !defense && life.turn < cl.until) {
    // Nobody finishes paying for a form once you leave
    cl.state = 'none'
    return
  }
  if (cl.state === 'waiting' && life.turn >= cl.until) {
    if (cl.lied && rng.chance(c.odds.caught)) {
      w.issue = cl.issue
      life.memory.flags.aero_caught = life.turn
      return deny(c.lieBar, c.caught)
    }
    if (!cl.lied && bad.length && cl.until - cl.since < c.slow) {
      cl.until = life.turn + 1
      cl.issue = bad[0]
      return tell(life, 3, 'bad', line(life, rng, c.slowLine, w))
    }
    if (!cl.lied && !rng.chance(odds)) return deny(c.bar, c.no)
    cl.state = 'held'
    cl.until = life.turn
    tell(life, 2, 'good', line(life, rng, c.yes, w))
    news(life, 'aeroCleared')
    const job = life.career.job
    if (job && defense) job.pay = Math.round(job.pay * (1 + AERO.kinds.defense.clearPay))
    bump(life, 'happiness', 4)
    return
  }
  if (cl.state === 'review' && life.turn >= cl.until) {
    if (!rng.chance(odds)) return deny(c.bar, c.gone)
    cl.state = 'held'
    cl.until = life.turn
    return tell(life, 3, 'good', line(life, rng, c.kept, w))
  }
  if (cl.state !== 'held') return
  if (defense) cl.until = life.turn
  else if (life.turn - cl.until >= c.lapse) {
    cl.state = 'lapsed'
    return say(life, 'info', line(life, rng, AERO.say.lapsed, w))
  }
  if (defense && bad.length && rng.chance(c.debtWatch)) openReview(life, rng, bad[0])
}
export function openReview(life: Life, rng: Rng, issue: string) {
  const cl = aeroOf(life).clear
  if (cl.state !== 'held') return
  Object.assign(cl, { state: 'review', since: life.turn, until: life.turn + 1, issue })
  tell(life, 2, 'bad', line(life, rng, AERO.clear.review, { issue }))
}

// ---- Stock ----
export const stockOpen = (s: { employer: string; window: boolean }) => !!employerOf(s.employer).stock?.open || s.window
function stockYear(life: Life, a: Aero, rng: Rng) {
  const job = life.career.job
  const cfg = AERO.startup
  for (const s of [...a.stock]) {
    const e = employerOf(s.employer)
    const mine = job?.employer === s.employer
    const plan = e.stock!
    const w = () => ({ company: s.employer, worth: money(round(s.value, s.value > 100000 ? 1000 : 100)) })
    s.window = false
    if (AERO.kinds[e.kind].madeup) {
      s.value = Math.round(s.value * (1 + rng.range(cfg.swing[0], cfg.swing[1])) + (mine ? job!.pay * plan.share : 0))
      const slump = life.world.phase === 'recession' ? 1.6 : life.world.phase === 'boom' ? 0.7 : 1
      const roll = rng.next()
      const fold = mine && inWarehouse(life) ? 0 : Math.max(0.02, (cfg.fold + (s.flew ? cfg.flewFold : 0)) * slump)
      if (roll < fold) {
        a.stock.splice(a.stock.indexOf(s), 1)
        if (mine) {
          tell(life, 2, 'bad', line(life, rng, AERO.lines.folded, w()))
          news(life, 'aeroFolded', { company: s.employer })
          bump(life, 'happiness', -9)
          bump(life, 'stress', 8)
          endJob(life, 'The company closed')
          life.money.cash += Math.round(Math.min(18000, job!.pay * 0.15))
        } else say(life, 'bad', line(life, rng, AERO.lines.folded, w()))
        continue
      }
      if (roll > 1 - (cfg.exit + (s.flew ? cfg.flewExit : 0)) && s.value > 1000) {
        const got = Math.round(s.value * rng.range(cfg.times[0], cfg.times[1]) * (1 - AERO.moves.sell.tax))
        a.stock.splice(a.stock.indexOf(s), 1)
        life.money.cash += got
        tell(life, 1, 'good', line(life, rng, AERO.lines.exit, { company: s.employer, worth: money(got) }))
        news(life, 'aeroExit', { company: s.employer })
        win(life, `${s.employer} stock paid ${money(got)}`, got > 400000 ? 85 : 50)
        bump(life, 'happiness', 10)
        continue
      }
      if (mine) tell(life, 4, 'money', line(life, rng, AERO.lines.grant, w()))
      continue
    }
    s.value = Math.max(0, Math.round(s.value * (1 + clamp(life.world.stock * 0.6 + rng.normal(0.05, 0.2), -0.45, 0.8)) + (mine ? job!.pay * plan.share : 0)))
    s.window = !plan.open && s.value > 5000 && rng.chance(0.4)
    if (s.value > 1000 && (mine || s.window)) tell(life, 4, 'money', line(life, rng, s.window ? AERO.lines.window : plan.open ? AERO.lines.grantOpen : AERO.lines.grant, w()))
    if (!mine && s.value < 500) a.stock.splice(a.stock.indexOf(s), 1)
  }
}

// ---- The year ----
export const aeroLoad = (life: Life) => {
  const kind = life.career.job && isAero(life.career.job.careerId) ? aeroKind(life) : null
  const school = life.career.aero?.school
  return { hours: (kind ? AERO.kinds[kind].hours : 0) + (school?.id === 'ms' ? AERO.moves.night.hours : 0), stress: school ? AERO.moves.night.stress : 0 }
}
/** What judgment and the wrong side of a locked door do to your performance. */
export function aeroPerf(life: Life): number {
  const job = life.career.job
  const a = life.career.aero
  if (!job || !a || !isAero(job.careerId)) return 0
  return (a.judge - 50) * AERO.judge.perf + (aeroKind(life) === 'defense' && ['waiting', 'review', 'denied'].includes(a.clear.state) ? AERO.clear.drag : 0)
}
/** Everything about aerospace that happens in a year, whether or not you still work in it. */
export function aeroYear(life: Life) {
  const a = life.career.aero
  if (!a) return
  const rng = stream(life, 'aero')
  const job = life.career.job
  const inIt = !!job && isAero(job.careerId)
  if (inIt && job!.years > 0) {
    const j = AERO.judge
    const slow = (life.career.exp.aerospace ?? 0) > j.after ? j.late : 1
    learn(a, (j.grow + (life.career.effort === 'high' ? j.hard : 0)) * slow)
    if (life.career.effort === 'low') learn(a, j.coast)
    if (job!.careerId === 'aerospace') {
      a.step = Math.max(a.step, job!.level)
      a.away = 0
    } else a.away++
  }
  clearYear(life, a, rng)
  if (a.school) schoolDone(life, a, inIt, rng)
  if (inIt && job!.years > 0) programYear(life, a, rng)
  if (job?.careerId === 'astronaut') missionYear(life, a, rng)
  stockYear(life, a, rng)
  forkCard(life, a)
}
function schoolDone(life: Life, a: Aero, inIt: boolean, rng: Rng) {
  const s = a.school!
  if (!inIt) {
    a.school = null
    return say(life, 'school', AERO.say.nightStop[0])
  }
  if (--s.left > 0) return
  a.school = null
  if (s.id === 'tps') {
    life.career.licenses.push('tps')
    a.judge = clamp(a.judge + 5, 0, 100)
    tell(life, 1, 'good', AERO.say.tpsDone[0])
    news(life, 'aeroTps')
    win(life, 'Graduated from test pilot school', 75)
    bump(life, 'reputation', 7)
    bump(life, 'happiness', 6)
    return
  }
  life.edu.degrees.push({ level: 'master', schoolName: rng.pick(AERO.schools.list).name, schoolType: 'aero_ms', major: collegeDegree(life)?.major ?? 'aerospace_engineering', gpa: 3.6, age: life.age })
  if (eduRank.master > eduRank[life.edu.level]) life.edu.level = 'master'
  a.judge = clamp(a.judge + AERO.judge.ms, 0, 100)
  tell(life, 1, 'good', AERO.say.nightDone[0])
  big(life, { kind: 'graduation', head: life.edu.degrees.at(-1)!.schoolName, sub: 'Aerospace master’s' })
  win(life, 'Earned a master’s at night', 45)
  bump(life, 'happiness', 6)
}
function missionYear(life: Life, a: Aero, rng: Rng) {
  const job = life.career.job!
  if (job.level < 1) return
  if (!rng.chance(a.missions ? 0.2 : 0.34)) return say(life, 'work', line(life, rng, AERO.say.missionWait, {}))
  a.missions++
  tell(life, 1, 'good', line(life, rng, AERO.say.mission, { months: `${NUMBERS[rng.int(5, 8)]} months` }))
  news(life, 'aeroMission')
  win(life, a.missions === 1 ? 'Went to space' : `Went to space ${a.missions} times`, 99)
  bump(life, 'happiness', 14)
  bump(life, 'reputation', 10)
  bump(life, 'health', -4)
  life.tally.impact += 5
}

// ---- Moves ----
export interface Move { id: string; name: string; detail: string; standing: Standing }
/** Which seat in management your step on the technical side is worth here. */
function leadLevel(life: Life): number {
  const job = life.career.job!
  const e = employerOf(job.employer)
  const row = ruleRow(e, 'aerospace', job.level)
  return landAt(e, 'aerospace_mgmt', row >= 5 ? 2 : row === 4 ? 1 : 0).level
}
/** Far enough up that somebody asks about the other ladder. */
const canLead = (job: Job) => ruleRow(employerOf(job.employer), 'aerospace', job.level) >= 2
export function leadStanding(life: Life): Standing {
  const m = AERO.moves.lead
  const job = life.career.job!
  const to = leadLevel(life)
  return rule([atLeast('Years in aerospace', m.years, life.career.exp.aerospace ?? 0, 0, whole), atLeast('Performance', m.perf, life.career.perf, 0, whole, 'Work Harder raises it every year.'), ...aeroNeeds(life, { careerId: 'aerospace_mgmt', level: to, pool: job.pool }).filter(n => n.label === 'Security clearance')])
}
export const classIn = (life: Life) => { const every = AERO.moves.astronaut.every; return (every - ((life.turn + (life.seed % every)) % every)) % every }
export function astronautOdds(life: Life): number {
  const m = AERO.moves.astronaut
  const a = aeroOf(life)
  const has = (id: string) => life.edu.degrees.some(d => d.schoolType === id)
  return clamp(m.odds + (a.judge - m.judge) * 0.001 + (life.career.licenses.includes('tps') ? 0.03 : 0) + (has('aero_phd') ? 0.02 : 0) + (life.career.perf - m.perf) * 0.0005, m.odds, m.best)
}
export function aeroMoves(life: Life): Move[] {
  const job = life.career.job
  const a = life.career.aero
  if (!a) return []
  const m = AERO.moves
  const out: Move[] = []
  const add = (id: string, x: { name: string; detail: string }, needs: Need[]) => out.push({ id, name: x.name, detail: x.detail, standing: rule(needs) })
  const has = (id: string) => life.edu.degrees.some(d => d.schoolType === id)
  if (job?.careerId === 'aerospace' && canLead(job)) add('lead', m.lead, leadStanding(life).needs)
  if (job?.careerId === 'aerospace_mgmt') add('bench', m.bench, [])
  if (job && isAero(job.careerId)) {
    const kind = aeroKind(life)!
    if (kind === 'defense' && ['none', 'lapsed', 'denied'].includes(a.clear.state)) add('clear', m.clear, a.clear.state === 'denied' ? [must('Waiting period', life.turn >= a.clear.until, `${Math.max(0, a.clear.until - life.turn)} to go`, undefined, 'Over')] : [])
    if (!has('aero_ms') && !has('aero_phd') && !a.school) add('night', m.night, [atLeast('Years with this employer', 1, job.years, 0, whole), must('An employer that pays for it', kind !== 'startup', kind === 'startup' ? 'Not here' : 'Yes')])
    if ((life.career.trackYears.aero_test ?? 0) > 0 && !life.career.licenses.includes('tps') && !a.school) {
      add('tps', m.tps, [atLeast(`Years in ${inline(trackById('aero_test').name)}`, m.tps.track, life.career.trackYears.aero_test ?? 0, 0, whole), atLeast('GPA', m.tps.gpa, collegeDegree(life)?.gpa ?? 0, 0, gpaText), atLeast('Health', m.tps.health, life.stats.health, 0, whole, 'Use your free time for fitness.'), atLeast('Performance', m.tps.perf, life.career.perf, 0, whole), must('Age', life.age >= m.tps.age[0] && life.age <= m.tps.age[1], String(life.age), undefined, m.tps.age.join(' to '))])
    }
    if ((life.career.exp.aerospace ?? 0) >= m.astronaut.years && life.age <= m.astronaut.age[1]) {
      const x = m.astronaut
      const left = classIn(life)
      add('astronaut', x, [
        must('Master’s, PhD or test pilot school', has('aero_ms') || has('aero_phd') || life.career.licenses.includes('tps'), has('aero_phd') ? 'PhD' : has('aero_ms') ? 'Master’s' : life.career.licenses.includes('tps') ? 'Test pilot school' : 'None'),
        atLeast('Health', x.health, life.stats.health, 0, whole, 'Use your free time for fitness.'), atLeast('Performance', x.perf, life.career.perf, 0, whole), atLeast('Engineering judgment', x.judge, a.judge, 0, whole, JUDGE_TIP),
        must('Age', life.age >= x.age[0], String(life.age), undefined, x.age.join(' to ')), must('A class that is hiring', left === 0 && life.memory.flags.aero_astro !== life.turn, left ? `Opens in ${yearsWord(left)}` : life.memory.flags.aero_astro === life.turn ? 'You applied' : 'Yes', 'A new class every four years.'),
      ])
    }
  }
  return out
}
export const JUDGE_TIP = 'It grows with the years, with Work Harder and with the calls you make.'
export function aeroMove(life: Life, id: string): string | null {
  const a = life.career.aero
  if (!a) return 'You have not worked in aerospace.'
  const [what, who] = id.split(':')
  const rng = stream(life, `aeromove-${what}`)
  if (what === 'sell') {
    const s = a.stock.find(x => x.employer === who)
    if (!s || s.value < 1) return 'There is nothing to sell.'
    if (!stockOpen(s)) return 'Nobody can buy it this year. Private companies open a window every few years.'
    const got = Math.round(s.value * (1 - AERO.moves.sell.tax))
    s.value = 0
    life.money.cash += got
    if (life.career.job?.employer !== s.employer) a.stock.splice(a.stock.indexOf(s), 1)
    say(life, 'money', put(AERO.say.sold[0], { company: who, worth: money(got) }))
    return null
  }
  const move = aeroMoves(life).find(x => x.id === what)
  const job = life.career.job
  if (!move || !job) return 'That is not a move this job has.'
  if (move.standing.status !== 'ready') return `Not yet. ${missingLine(move.standing)}.`
  if (what === 'clear') { clearCard(life); return null }
  if (what === 'night') {
    a.school = { id: 'ms', left: AERO.moves.night.years }
    say(life, 'school', put(AERO.say.night[0], { company: job.employer }))
    return null
  }
  if (what === 'tps') {
    a.school = { id: 'tps', left: 1 }
    say(life, 'work', put(AERO.say.tps[0], { company: job.employer }))
    return null
  }
  if (what === 'astronaut') {
    life.memory.flags.aero_astro = life.turn
    if (!rng.chance(astronautOdds(life))) {
      say(life, 'work', line(life, rng, AERO.say.astroNo, {}))
      return null
    }
    const def = careerById('astronaut')
    takeJob(life, { careerId: 'astronaut', level: 0, title: def.levels[0].title, employer: `NASA ${AERO.employers.find(e => e.id === 'nasa')!.centers!.houston}`, pool: 'aero_gov', pay: def.levels[0].pay[1], city: 'houston', stressShift: 0 }, true)
    tell(life, 1, 'good', AERO.say.astroYes[0])
    news(life, 'aeroAstronaut')
    win(life, 'Picked to be an astronaut', 99)
    bump(life, 'happiness', 15)
    bump(life, 'reputation', 12)
    return null
  }
  // Two ladders, and what it costs to change over
  const to: Path = what === 'lead' ? 'aerospace_mgmt' : 'aerospace'
  const top = topStep(employerOf(job.employer), to)
  const level = to === 'aerospace_mgmt' ? leadLevel(life) : clamp(a.step - (a.away >= AERO.moves.bench.away ? 1 : 0), 0, top)
  const x = to === 'aerospace_mgmt' ? AERO.moves.lead : AERO.moves.bench
  Object.assign(job, { careerId: to, level, yearsAtLevel: 0 })
  delete job.seat
  delete life.memory.flags.ready_promo
  a.chief = null
  job.title = jobTitle(life, to, level)
  const range = payBand(life, to, level, life.city)
  job.pay = round(to === 'aerospace_mgmt' ? Math.max(job.pay * 1.03, band(range, 0.2)) : Math.min(job.pay, range[2]), 250)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
  life.career.perf = clamp(life.career.perf + x.dip, 0, 100)
  life.memory.flags.aero_fork = life.turn
  say(life, 'work', put((to === 'aerospace_mgmt' ? AERO.say.lead : AERO.say.bench)[0], { title: withArticle(job.title), pay: money(job.pay) }))
  return null
}

// ---- Cards ----
/** Asked once, when both ladders are really open. */
function forkCard(life: Life, a: Aero) {
  const job = life.career.job
  if (!job || job.careerId !== 'aerospace' || !canLead(job) || 'aero_fork' in life.memory.flags || leadStanding(life).status !== 'ready' || life.pending.length > 1) return
  life.memory.flags.aero_fork = life.turn
  const c = AERO.cards.fork as Words
  const e = employerOf(job.employer)
  const to = leadLevel(life)
  const next = e.ladder[job.level + 1]?.title
  const w: Words = { boss: job.boss.split(' ')[0], top: withArticle(e.ladder.at(-1)!.title), next: next ? withArticle(next) : 'at another company', lead: withArticle(aeroTitle(life, 'aerospace_mgmt', to)), pay: money(round(Math.max(job.pay * 1.03, band(payBand(life, 'aerospace_mgmt', to, life.city), 0.2)), 1000)) }
  a.step = Math.max(a.step, job.level)
  life.pending.push({ id: uid(life, 'p'), kind: 'aero', title: c.title, text: put(c.text, w), options: ['tech', 'lead', 'later'].map(id => ({ id, label: c[id], detail: put(c[`${id}Note`], w) })), data: { what: 'fork' } })
}
/** The step where one job becomes two. */
export function chiefCard(life: Life) {
  const job = life.career.job
  const a = life.career.aero
  if (!job || !a || job.careerId !== 'aerospace_mgmt' || job.level !== CHIEF || a.chief) return
  a.chief = 'chief'
  const c = AERO.cards.chief as Words
  const pair = stepAt(employerOf(job.employer), 'aerospace_mgmt', CHIEF)!.title as string[]
  life.pending.push({ id: uid(life, 'p'), kind: 'aero', title: c.title, text: put(c.text, { program: a.program?.name ?? 'next program' }), options: [{ id: 'chief', label: pair[0], detail: c.chiefNote }, { id: 'director', label: pair[1], detail: c.directorNote }], data: { what: 'chief' } })
}
export function aeroChoose(life: Life, what: string, option: string): string | null {
  const a = aeroOf(life)
  const rng = stream(life, `aerocard-${what}`)
  const job = life.career.job
  if (what === 'clear') {
    if (option === 'no') { say(life, 'choice', AERO.say.clearLater[0]); return null }
    const bad = clearIssues(life)
    const lied = option === 'leave'
    a.clear = { state: 'waiting', since: life.turn, until: life.turn + AERO.clear.wait, lied, issue: list(bad) }
    if (lied) life.memory.flags.aero_lied = life.turn
    say(life, 'choice', line(life, rng, lied ? AERO.say.clearLied : AERO.say.clearSent, { issue: list(bad) }))
    return null
  }
  if (!job) return null
  if (what === 'chief') {
    a.chief = option === 'director' ? 'director' : 'chief'
    if (a.chief === 'chief') a.judge = clamp(a.judge + 3, 0, 100)
    else job.pay = round(job.pay * 1.04, 250)
    job.title = jobTitle(life, job.careerId, job.level)
    big(life, { kind: 'promotion', head: job.title, sub: job.employer, from: Math.round(job.pay), to: Math.round(job.pay) })
    say(life, 'choice', `You chose ${inline(job.title)}.`)
    return null
  }
  if (option === 'lead') return aeroMove(life, 'lead')
  say(life, 'choice', put((option === 'tech' ? AERO.say.tech : AERO.say.later)[0], { boss: job.boss.split(' ')[0] }))
  if (option === 'tech') a.judge = clamp(a.judge + 1, 0, 100)
  return null
}

// ---- Events ----
/** Words an aerospace event can use. */
export function aeroWords(life: Life, rng: Rng): Words {
  const p = life.career.aero?.program
  const b = p ? buildOf(p) : AERO.builds.aircraft
  const kind = aeroKind(life)
  return { program: p?.name ?? 'program', what: p?.what ?? 'an aircraft', noun: b.noun, supplier: rng.pick(AERO.suppliers), startup: rng.pick(AERO.startups.filter(s => s !== life.career.job?.employer)), kindName: kind ? AERO.kinds[kind].short.toLowerCase() : 'aerospace' }
}
export function aeroFx(life: Life, fx: NonNullable<Fx['aero']>, words: Words, rng: Rng) {
  const a = aeroOf(life)
  const job = life.career.job
  const p = a.program
  if (fx.judge) learn(a, fx.judge * (fx.judge > 0 ? AERO.judge.event : 1))
  if (p && fx.health) p.health = clamp(p.health + fx.health, 0, 100)
  if (p && fx.slip) p.years -= 1
  if (fx.cancel && p) {
    say(life, 'bad', put(AERO.say.canceled[0], { program: p.name }))
    a.program = null
  }
  if (fx.flew && p) {
    p.stage = 5
    p.years = 0
    a.flights++
    for (const s of a.stock) if (s.employer === job?.employer) s.flew = true
    news(life, 'aeroFlew', { program: p.name })
  }
  if (fx.clear === 'review') openReview(life, rng, 'what you left off the form')
  if (fx.stock && job) for (const s of a.stock) if (s.employer === job.employer) s.value = Math.round(s.value * (1 + fx.stock))
  if (fx.lead && job?.careerId === 'aerospace') aeroMove(life, 'lead')
  if (fx.join && job && isAero(job.careerId)) {
    const e = AERO.employers.find(x => x.id === 'startup')!
    say(life, 'choice', `You left ${job.employer} for ${words.startup}.`)
    const spot = placeFor(life, careerById(job.careerId), job.level, rng, undefined, e)
    const o = makeOpening(life, careerById(job.careerId), job.level, rng, null, undefined, { ...spot, employer: words.startup })
    takeJob(life, { ...o, pay: round(band(payBand(life, job.careerId, o.level, o.city, null, words.startup), 0.45), 250) })
  }
}
/** Where you could live for it, in words. */
export const citiesOf = (e: AeroEmployer) => e.cities.map(c => cityById(c).name)
