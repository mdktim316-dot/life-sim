// Having kids, raising them and watching them leave. What they turn into comes from how you raise them, and a grown kid is a whole person.
import { HOODS, KID_COLLEGE, LOVE, NAMES, gradProgram, PEOPLE, SCHOOL_TYPES, cityById, type KidRaise } from '../data'
import { hoodOf } from './hoods'
import { where } from './rentals'
import { hash, Rng, stream } from '../rng'
import type { Kid, Life, Person, Pronoun, Wealth } from '../types'
import { hasHealthCover } from '../cond'
import { big, bump, clamp, inline, isMinor, lerp, money, say, sum, tell, uid, news } from '../util'
import { charge } from './wallet'
import { article, doing, line, findWork, firstName, freshName, kidsOf, littleOnes, mateOf, meetPerson, ownYear, pronounWord, spousePay, traitOf } from './people'

import { pickCollege, pickGrad } from './campus'

const read = (table: number[][], age: number) => {
  if (age <= table[0][0]) return table[0][1]
  for (let i = 1; i < table.length; i++) if (age <= table[i][0]) return lerp(table[i - 1][1], table[i][1], (age - table[i - 1][0]) / (table[i][0] - table[i - 1][0]))
  return 0
}
/** Two people who could have a baby without a clinic. Pronouns only say so much, so "they" keeps it open. */
export function fertile(life: Life, p: Person): number {
  const pair = [life.pronoun, p.pronoun]
  if (!pair.includes('they') && pair[0] === pair[1]) return 0
  const age = pair[0] === 'she' ? life.age : pair[1] === 'she' ? p.age : Math.min(life.age, p.age)
  return read(LOVE.birth.odds, age)
}
export const kidRoom = (life: Life) => kidsOf(life).length < LOVE.kids.most
const homeFor = (life: Life) => !['campus', 'barracks', 'parents', 'couch', 'homeless'].includes(life.housing)

/** This year's chance that trying works out. */
export const babyOdds = (life: Life, p: Person) => fertile(life, p) * (life.love.hopes === 'open' ? LOVE.birth.open : 1)
export function mateBaby(life: Life, p: Person, rng: Rng) {
  if (!kidRoom(life) || life.pending.some(c => c.kind === 'baby') || !rng.chance(babyOdds(life, p))) {
    if (life.love.hopes === 'yes' && fertile(life, p) > 0 && kidRoom(life)) say(life, 'people', `Still trying for a baby with ${firstName(p)}. This was not the year.`)
    return
  }
  const bill = hasHealthCover(life) ? LOVE.birth.insured : LOVE.birth.uninsured
  charge(life, bill, 'Medical debt')
  say(life, 'money', `The hospital bill came to ${money(bill)}${hasHealthCover(life) ? ' after insurance' : ' without insurance'}.`)
  arrive(life, rng, 'birth', p.id)
  if (rng.chance(LOVE.birth.twins) && kidRoom(life)) arrive(life, rng, 'birth', p.id, true)
}
/** A baby waits for a name. */
function arrive(life: Life, rng: Rng, from: Kid['from'], other: string | null, twin = false) {
  const pronoun = rng.pick(['she', 'he'] as const)
  const waiting = life.pending.filter(c => c.kind === 'baby').flatMap(c => c.options.map(o => o.id))
  const names: string[] = []
  while (names.length < 4) {
    const n = freshName(life, pronoun, rng)
    if (!names.includes(n) && !waiting.includes(n)) names.push(n)
  }
  const weight = `${rng.int(6, 8)} pounds, ${rng.int(1, 11)} ounces`
  life.pending.push({
    id: uid(life, 'p'), kind: 'baby', title: twin ? 'And another one' : from === 'adopted' ? 'The call came' : pronoun === 'she' ? 'It\'s a girl' : 'It\'s a boy',
    text: twin ? `Nobody had seen the second one on the first scan. ${weight}, four minutes later. ${pronoun === 'she' ? 'She' : 'He'} needs a name too.` : from === 'adopted' ? `Two years of forms, and then one phone call on a Tuesday. A ${pronoun === 'she' ? 'girl' : 'boy'}, nine days old. What will you call ${pronoun === 'she' ? 'her' : 'him'}?` : `${weight}, and already unimpressed with the lighting. What will you call ${pronoun === 'she' ? 'her' : 'him'}?`,
    options: names.map(n => ({ id: n, label: n })), data: { pronoun, other, from },
  })
}
function newKid(life: Life, name: string, pronoun: Pronoun, age: number, from: Kid['from'], other: string | null): Person {
  const rng = new Rng(hash(`${life.seed}|kid|${name}|${life.turn}`))
  const mate = other ? life.people.find(p => p.id === other) : undefined
  const near = (n: number) => Math.round(clamp(n + rng.normal(0, 14), 8, 96))
  const own = from === 'birth'
  const kid: Kid = {
    other, from, raise: 'steady', fund: 0, custody: 'full',
    stats: { health: near(74), happiness: near(68), smarts: near(own ? life.stats.smarts * 0.5 + 27 : 52), looks: near(own ? life.stats.looks * 0.5 + 27 : 52), discipline: near(48) },
  }
  const last = life.last
  const p = meetPerson(life, 'child', pronoun, `${name} ${last}`, age, age ? 46 : 72, { kid, trait: rng.pick(LOVE.traits).id })
  if (mate) mate.rel = clamp(mate.rel + 5, 0, 100)
  return p
}
export function resolveBaby(life: Life, name: string, data: Record<string, unknown>) {
  const pronoun = data.pronoun as Pronoun
  newKid(life, name, pronoun, 0, data.from as Kid['from'], (data.other as string | null) ?? null)
  const first = kidsOf(life).length === 1
  tell(life, 1, 'good', `You named ${pronoun === 'she' ? 'her' : 'him'} ${name}. ${first ? 'You drove home from the hospital at eighteen miles an hour.' : 'The house has a new boss.'}`)
  big(life, { kind: 'birth', head: name, sub: `Your ${pronoun === 'she' ? 'daughter' : 'son'}` })
  bump(life, 'happiness', first ? 9 : 6)
  bump(life, 'stress', 4)
}

// ---- Other ways to a family ----
export type ClinicKind = 'round' | 'surrogate'
export function clinicView(life: Life, kind: ClinicKind): { cost: number; odds: number; no: string | null } {
  const c = LOVE.clinic
  const p = life.love.together ? mateOf(life) : undefined
  const could = [life.pronoun !== 'he' ? life.age : null, p && p.pronoun !== 'he' ? p.age : null].filter((n): n is number => n !== null)
  const odds = kind === 'surrogate' ? c.surrogateOdds : could.length ? read(c.odds, Math.min(...could)) : 0
  const cost = kind === 'surrogate' ? c.surrogate : c.round
  const no = life.age < 21 ? 'Clinics start at 21.' : life.age > c.mostAge ? 'Clinics stop here at this age.' : !homeFor(life) ? 'You need a place of your own first.' : !kidRoom(life) ? 'Your house is full.' : odds <= 0 ? 'A surrogate would be the way for you.'
    : life.memory.flags.clinic === life.turn ? 'One round a year is what a body and a budget can take.' : p?.own?.kids === 'no' ? `${firstName(p)} does not want kids.` : life.money.cash < cost ? `That costs ${money(cost)}. You have ${money(life.money.cash)}.` : null
  return { cost, odds, no }
}
export function clinic(life: Life, kind: ClinicKind): string | null {
  const v = clinicView(life, kind)
  if (v.no) return v.no
  life.memory.flags.clinic = life.turn
  life.money.cash -= v.cost
  const rng = stream(life, 'clinic')
  if (rng.chance(v.odds)) {
    say(life, 'people', kind === 'surrogate' ? `You found a surrogate named ${rng.pick(PEOPLE.first.she)}, who sent you a photo every Sunday. It cost ${money(v.cost)}.` : `The clinic called on a Wednesday and said the word yes. It cost ${money(v.cost)}.`)
    arrive(life, rng, 'birth', life.love.together ? mateOf(life)?.id ?? null : null)
  } else {
    say(life, 'bad', `The round did not take. The clinic billed ${money(v.cost)} and mailed a pamphlet about next time.`)
    bump(life, 'happiness', -7)
    bump(life, 'stress', 4)
  }
  return null
}
export function adoptView(life: Life, kind: 'foster' | 'private'): { cost: number; no: string | null } {
  const a = LOVE.adopt
  const cost = kind === 'private' ? a.private : a.foster
  const income = (life.career.job?.pay ?? 0) + spousePay(life) + (life.career.retired ? life.money.benefit + life.money.pension + life.money.brokerage * 0.04 : 0)
  const mate = life.love.together ? mateOf(life) : undefined
  const no = life.age < a.minAge ? `You have to be ${a.minAge}.` : life.age > 62 ? 'Agencies look for younger homes.' : life.love.adopt ? 'You are already on a list.' : 'record' in life.memory.flags ? 'A criminal record rules it out.' : !homeFor(life) ? 'You need a place of your own first.' : income < a.minIncome ? `They look for steady income of ${money(a.minIncome)} or more.`
    : !kidRoom(life) ? 'Your house is full.' : mate?.own?.kids === 'no' ? `${firstName(mate)} does not want kids.` : life.money.cash < cost ? `That costs ${money(cost)}. You have ${money(life.money.cash)}.` : null
  return { cost, no }
}
export function adopt(life: Life, kind: 'foster' | 'private'): string | null {
  const v = adoptView(life, kind)
  if (v.no) return v.no
  const rng = stream(life, 'adopt')
  life.money.cash -= v.cost
  life.love.adopt = { kind, turn: life.turn + rng.int(LOVE.adopt.wait[0], LOVE.adopt.wait[1]) }
  say(life, 'people', kind === 'private' ? `You signed with an adoption agency for ${money(v.cost)}. Now there is a binder, a home visit and a wait.` : `You finished the foster classes and the home visit. The caseworker counted your smoke detectors and wrote something nice down.`)
  return null
}
function adoptYear(life: Life) {
  const a = life.love.adopt
  if (!a || life.turn < a.turn || life.pending.some(c => c.kind === 'baby')) return
  life.love.adopt = null
  const rng = stream(life, 'adopted')
  const other = life.love.together ? mateOf(life)?.id ?? null : null
  const credit = Math.min(LOVE.adopt.credit, a.kind === 'private' ? LOVE.adopt.private : LOVE.adopt.foster, life.money.sheet?.fedTax ?? 0)
  if (credit > 200) {
    life.money.cash += credit
    say(life, 'money', `The adoption tax credit gave back ${money(credit)}.`)
  }
  if (a.kind === 'private') return arrive(life, rng, 'adopted', other)
  const pronoun = rng.pick(['she', 'he'] as const)
  const age = rng.int(2, 11)
  const name = freshName(life, pronoun, rng)
  newKid(life, name, pronoun, age, 'adopted', other)
  tell(life, 1, 'good', `The judge asked ${name}, who is ${age}, if this was the right family. ${name} said "obviously." You adopted ${pronoun === 'she' ? 'her' : 'him'} at 10:40 in the morning.`)
  big(life, { kind: 'birth', head: name, sub: `Your ${pronoun === 'she' ? 'daughter' : 'son'}, ${age}` })
  bump(life, 'happiness', 10)
}

// ---- Raising them ----
export function raiseKid(life: Life, who: string, value: KidRaise): string | null {
  const p = littleOnes(life).find(x => x.id === who)
  if (!p?.kid) return 'They are past being raised.'
  p.kid.raise = value
  return null
}
/** Still young enough, or still in school, to save for. */
export const canSave = (p: Person) => !!p.kid && (p.age < 18 || (!!p.kid.school && p.age <= LOVE.plan.most))
/** Kids with a 529, or who could have one. */
export const planKids = (life: Life) => kidsOf(life).filter(canSave)
/** Puts money in a child's 529, once or every year from here on. */
export function fundKid(life: Life, who: string, amount: number, every = false): string | null {
  const p = kidsOf(life).find(x => x.id === who)
  if (!p?.kid || !canSave(p)) return 'There is no school to save for.'
  const name = firstName(p)
  if (every) {
    if (!Number.isFinite(amount) || amount < 0) return 'Pick an amount.'
    if (amount >= 1) p.kid.save = Math.round(amount)
    else delete p.kid.save
    say(life, 'money', amount >= 1 ? `You set up ${money(amount)} a year for ${name}'s 529 plan.` : `You stopped the yearly money for ${name}'s 529 plan.`)
    return null
  }
  if (!Number.isFinite(amount) || amount < 50) return 'Pick an amount.'
  if (amount > life.money.cash) return `You have ${money(life.money.cash)}.`
  life.money.cash -= amount
  p.kid.fund += amount
  say(life, 'money', `You put ${money(amount)} into ${name}'s 529 plan. It holds ${money(p.kid.fund)}.`)
  return null
}
/** What the yearly plans add up to. */
export const planYearly = (life: Life) => sum(planKids(life).map(p => p.kid!.save ?? 0))
/** The yearly money goes in, less for everybody in a year that could not cover it. */
export function fillPlans(life: Life, paid: number) {
  const want = planYearly(life)
  if (want > 0) for (const p of planKids(life)) p.kid!.fund += (p.kid!.save ?? 0) * (paid / want)
}
/** Where a child is headed and what all of it would cost. Too young to tell means a state school. */
export function collegeCost(life: Life, p: Person, at?: string) {
  const g = gradeOf(p)
  const bar = LOVE.kidJobs.grades
  const id = g >= bar.top ? 'ivy' : g >= bar.state ? 'in_state' : 'community'
  const type = SCHOOL_TYPES.find(t => t.id === (at ?? (p.age < LOVE.plan.knows ? 'in_state' : id)))!
  const income = (life.career.job?.pay ?? 0) + spousePay(life)
  const yearly = Math.round(income > 170000 ? type.budget : type.net)
  return { type, yearly, total: yearly * type.years }
}
/** What a 529 should hold when school starts, and how much of the bill that is. */
export function planView(life: Life, p: Person, save = p.kid!.save ?? 0, extra = 0) {
  const k = p.kid!
  const cost = k.school ? { name: k.school.name, total: k.school.yearly * k.school.left, years: k.school.left } : (({ type, total }) => ({ name: type.name, total, years: type.years }))(collegeCost(life, p))
  const wait = Math.max(0, 18 - p.age)
  let holds = k.fund + extra
  for (let i = 0; i < wait; i++) holds = (holds + save) * (1 + LOVE.plan.expect)
  // What goes in while they are in school counts too
  const during = save * Math.max(0, k.school ? cost.years - 1 : 0)
  return { ...cost, wait, holds: Math.round(holds), covers: cost.total > 0 ? Math.min(1, (holds + during) / cost.total) : 1, short: Math.max(0, Math.round(cost.total - holds - during)) }
}
/** School readiness: how the teachers would put it, in one number. */
export const gradeOf = (p: Person) => (p.kid ? p.kid.stats.smarts * 0.58 + p.kid.stats.discipline * 0.42 : 0)
export function reportCard(p: Person): string {
  const g = gradeOf(p)
  const b = LOVE.kidJobs.grades
  return g >= b.top ? 'Top of the class' : g >= b.state ? 'Mostly As and Bs' : g >= b.college ? 'Solid Bs and Cs' : g >= b.trade ? 'Getting by' : 'Struggling'
}
function grow(life: Life, p: Person, rng: Rng) {
  const k = p.kid!
  k.childhoodBond = p.rel
  const s = k.stats
  const how = LOVE.raise.find(r => r.id === k.raise)!
  // Time is what is left after work and everyone else
  const near = (p.rel - 50) * 0.3
  const money = life.money.cash + life.money.brokerage < 1500 ? -6 : 0
  const pull = (key: keyof Kid['stats'], to: number, by: number) => { s[key] = clamp(s[key] + (clamp(to, 0, 100) - s[key]) * by + rng.normal(0, 2.2), 0, 100) }
  pull('happiness', 62 + near + how.happy + money - (k.split !== undefined && life.turn - k.split < 4 ? 12 : 0) + (life.stats.stress > 72 ? -6 : 0), 0.3)
  // Some of it is who they were born as, so nothing pulls all the way
  pull('smarts', 48 + (life.stats.smarts - 50) * 0.4 + how.smarts + near * 0.4 + { poor: -4, working: -2, middle: 0, upper: 4, rich: 6 }[worthOf(life)] + ((hoodOf(life.city, where(life).hood)?.schools ?? 3) - 3) * HOODS.kids.smarts, 0.055)
  pull('discipline', 46 + (traitOf(p).drive - 0.55) * 24 + how.discipline + (life.stats.discipline - 50) * 0.35 + near * 0.3, 0.09)
  pull('health', 78, 0.15)
  k.fund = k.fund > 0 ? k.fund * (1 + LOVE.plan.rate + life.world.stock * LOVE.plan.stock) : 0
}
/** What a household making this much looks like from a kid's bedroom. */
export const levelOf = (pay: number): Wealth => pay > 350000 ? 'rich' : pay > 170000 ? 'upper' : pay > 70000 ? 'middle' : pay > 38000 ? 'working' : 'poor'
const worthOf = (life: Life) => levelOf((life.career.job?.pay ?? 0) + spousePay(life))

export function kidsYear(life: Life) {
  if (isMinor(life)) return
  adoptYear(life)
  for (const p of kidsOf(life)) {
    if (!p.kid) continue
    const rng = new Rng(hash(`${life.seed}|${life.turn}|kid|${p.id}`))
    const name = firstName(p)
    if (p.age < 18) {
      grow(life, p, rng)
      if (p.age === 5) say(life, 'people', `${name} started kindergarten. ${pronounWord(p, 'She', 'He', 'They')} walked in without looking back, and you sat in the car a while.`)
      if (p.age === 13) say(life, 'people', p.kid.stats.happiness >= 55 ? `${name} is thirteen and still laughs at your jokes, quietly, when nobody is around.` : `${name} is thirteen and keeps the door shut most nights.`)
    } else if (p.age === 18 && !p.work && !p.kid.school) finishHigh(life, p)
    else if (p.kid.school) college(life, p, rng)
    else if (p.work === undefined && p.age >= 18) firstJob(life, p, rng, 'none')
    else ownYear(life, p, rng)
  }
}
/** High school is over. What comes next depends on the eighteen years before it. */
function finishHigh(life: Life, p: Person) {
  const k = p.kid!
  const g = gradeOf(p)
  const rng = new Rng(hash(`${life.seed}|college|${p.id}`))
  const name = firstName(p)
  k.custody = 'full'
  const bar = LOVE.kidJobs.grades
  if (g < bar.trade) {
    tell(life, 1, 'info', `${name} graduated high school, barely, and threw the cap farther than anyone.`)
    return firstJob(life, p, rng, 'none')
  }
  if (g < bar.college) {
    tell(life, 1, 'good', `${name} graduated high school and wanted to learn a trade, not sit in another classroom.`)
    return firstJob(life, p, rng, 'trade')
  }
  const names = NAMES.schools as unknown as { community: Record<string, string> }
  const pick = g >= bar.state ? pickCollege(life, p, g, levelOf((life.career.job?.pay ?? 0) + spousePay(life)), rng) : null
  const school = pick?.name ?? names.community[cityById(life.city).state] ?? 'the community college'
  const { type, yearly, total } = collegeCost(life, p, pick?.type)
  const fund = Math.round(k.fund)
  const short = Math.max(0, total - fund)
  life.pending.push({
    id: uid(life, 'p'), kind: 'college', title: `${name} got into ${school}`,
    text: `${pronounWord(p, 'She', 'He', 'They')} read the email twice, then handed you the phone. ${pick ? `${pick.why} ` : ''}${type.years === 2 ? 'Two' : 'Four'} years come to about ${money(total)}${fund > 0 ? `, and the 529 plan holds ${money(fund)}` : ''}.`,
    options: [
      { id: 'all', label: short ? 'Pay for all of it' : 'Pay it from the 529', detail: short ? `${money(short / type.years)} a year from you` : `${money(total)}, already saved` },
      ...(short ? [{ id: 'half', label: 'Split it', detail: `${money(short / type.years / 2)} a year from you, the rest in loans` }, { id: 'none', label: fund ? 'Give the 529 and wish them luck' : 'Tell them it has to be loans', detail: `${money(short)} in their name` }] : []),
      { id: 'work', label: 'Say work first, school later' },
    ], data: { who: p.id, school, years: type.years, yearly, short: short / type.years, ...(pick ? { major: pick.major } : {}) },
  })
}
export function resolveCollege(life: Life, option: string, data: Record<string, unknown>) {
  const p = life.people.find(x => x.id === data.who && x.alive)
  if (!p?.kid) return
  const name = firstName(p)
  const rng = stream(life, `college-${p.id}`)
  if (option === 'work') {
    p.rel = clamp(p.rel - 7, 0, 100)
    say(life, 'choice', `You told ${name} to work for a while first. ${name} folded the letter and kept it.`)
    return firstJob(life, p, rng, 'trade')
  }
  const share = option === 'all' ? 1 : option === 'half' ? 0.5 : 0
  p.kid.school = { name: data.school as string, left: data.years as number, yearly: data.yearly as number, share }
  if ((data.years as number) < 4) p.kid.short = true
  if (data.major) p.kid.major = data.major as string
  p.rel = clamp(p.rel + (option === 'all' ? 9 : option === 'half' ? 4 : -4), 0, 100)
  tell(life, 1, 'good', line(life, rng, 'leave', { name, school: data.school as string, pay: share === 1 ? 'You covered it.' : share ? 'We split the bill.' : 'The loans are in a name you picked.' }))
  if (option !== 'none') bump(life, 'happiness', 4)
}
function college(life: Life, p: Person, rng: Rng) {
  const k = p.kid!
  const sc = k.school!
  const fromFund = Math.min(k.fund, sc.yearly)
  k.fund -= fromFund
  const rest = sc.yearly - fromFund
  k.debt = Math.round((k.debt ?? 0) + rest * (1 - sc.share))
  sc.left--
  const name = firstName(p)
  if (sc.left > 0 && k.stats.discipline < 36 && rng.chance(0.3)) {
    delete k.school
    tell(life, 1, 'bad', `${name} dropped out of ${sc.name} and came home with a laundry bag and no plan.`)
    news(life, 'kidOut', { name })
    return firstJob(life, p, rng, 'none')
  }
  if (sc.left > 0) return
  k.degree = sc.name
  delete k.school
  if (sc.then) {
    tell(life, 1, 'good', `${name} graduated from ${sc.name}. You cried at the part where they read the names.`)
    news(life, 'kidGrad', { name })
    bump(life, 'happiness', 6)
    return firstJob(life, p, rng, 'degree', sc.then)
  }
  tell(life, 1, 'good', line(life, rng, 'grad', { name, school: sc.name }))
  news(life, 'kidGrad', { name })
  bump(life, 'happiness', 5)
  // Pre-med and pre-law kids are the ones who go on
  const more = k.short ? undefined : LOVE.kidJobs.grad.find(x => k.stats.smarts >= x.smarts && k.stats.discipline >= x.discipline && rng.chance(x.odds * (!k.major || !x.majors ? 1 : x.majors.includes(k.major) ? 2.5 : 0.4)))
  if (more) {
    k.college = sc.name
    const program = gradProgram(more.program)!
    k.school = { name: pickGrad(life, p, more.program, rng), left: program.years, yearly: program.budget, share: 0, then: more.career }
    say(life, 'people', `${name} got into ${inline(program.name)} at ${k.school.name}. The loans are in ${pronounWord(p, 'her', 'his', 'their')} name, all ${money(program.budget * program.years)} of them.`)
    return
  }
  firstJob(life, p, rng, k.short || k.stats.smarts < 46 ? 'trade' : 'degree')
}
function firstJob(life: Life, p: Person, rng: Rng, how: 'degree' | 'trade' | 'none', exact?: string) {
  const k = p.kid!
  const jobs: Record<string, number> = exact ? { [exact]: 1 } : { ...((how === 'degree' && KID_COLLEGE.majors.find(m => m.id === k.major)?.jobs) || (LOVE.kidJobs[how] as Record<string, number>)) }
  if (!exact && !k.major && k.stats.smarts < 62) { delete jobs.software; delete jobs.engineering }
  p.work = findWork(life, 'middle', p.age, traitOf(p).drive, rng, jobs)
  if (k.fund > 500 && !k.school) {
    // Whatever is left in the fund is theirs to start with
    say(life, 'money', `You gave ${firstName(p)} the ${money(k.fund)} left in the 529 plan for a first apartment.`)
    k.saved = Math.round((k.saved ?? 0) + k.fund)
    k.fund = 0
    delete k.save
    p.rel = clamp(p.rel + 5, 0, 100)
  }
  say(life, 'people', `${firstName(p)} started work as ${article(doing(p))}, at ${money(p.work.pay)} a year.`)
}
