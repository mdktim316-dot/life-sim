// Everyone in your life: who they are, what they do for work and how their own year went.
import { plainTop, FAMILY, HAPPEN, LOVE, PEOPLE, SPECIALTIES, careerById, type Trait, firstNames } from '../data'
import { hash, Rng, stream } from '../rng'
import type { Life, Person, PersonWork, Pronoun, Role } from '../types'
import { band, bump, cityCost, cityPay, clamp, fresh, inline, money, netWorth, round, say, sum, tell, uid, news } from '../util'
import { addLoan } from './loans'
import { placeMood } from './rentals'
import { fieldMood } from './economy'
import { kinYear } from './firm'
import { mateStops } from './retireTalk'
import { leaveWork, startWork, yearsOn } from './past'
import { usualYears } from '../chain'

export const firstName = (p: Pick<Person, 'name'>) => p.name.split(' ')[0]
export const traitOf = (p: Pick<Person, 'trait'>): Trait => LOVE.traits.find(t => t.id === p.trait) ?? LOVE.traits[0]
export const them = (p: Pick<Person, 'pronoun'>) => ({ she: ['she', 'her', 'her'], he: ['he', 'him', 'his'], they: ['they', 'them', 'their'] })[p.pronoun]
const MATES: Role[] = ['partner', 'fiance', 'spouse']
/** The person you are seeing, engaged to or married to. */
export const mateOf = (life: Life) => life.people.find(p => p.alive && MATES.includes(p.role))
export const spouseOf = (life: Life) => life.people.find(p => p.alive && p.role === 'spouse')
export const kidsOf = (life: Life) => life.people.filter(p => p.alive && p.role === 'child')
/** Kids still growing up, wherever they sleep most nights. */
export const littleOnes = (life: Life) => kidsOf(life).filter(p => p.age < 18)
export const custodyShare = (p: Person) => (p.kid?.custody && p.kid.custody !== 'full' ? LOVE.custody[p.kid.custody] : 1)
export const payOf = (p?: Person) => p?.work?.pay ?? 0
/** What a spouse earns. It lands in the same account as yours. */
export const spousePay = (life: Life) => payOf(spouseOf(life))
export const pronounWord = (p: Pick<Person, 'pronoun'>, she: string, he: string, they: string) => (p.pronoun === 'she' ? she : p.pronoun === 'he' ? he : they)
export function roleName(p: Person): string {
  switch (p.role) {
    case 'mother': return 'Mother'
    case 'father': return 'Father'
    case 'friend': return 'Friend'
    case 'sibling': return pronounWord(p, 'Sister', 'Brother', 'Sibling')
    case 'partner': return pronounWord(p, 'Girlfriend', 'Boyfriend', 'Partner')
    case 'fiance': return pronounWord(p, 'Fiancée', 'Fiancé', 'Engaged to you')
    case 'spouse': return pronounWord(p, 'Wife', 'Husband', 'Spouse')
    case 'ex': return pronounWord(p, 'Ex-wife', 'Ex-husband', 'Ex')
    case 'child': return pronounWord(p, 'Daughter', 'Son', 'Child')
    case 'childlaw': return pronounWord(p, 'Daughter-in-law', 'Son-in-law', 'Child-in-law')
    case 'inlaw': return pronounWord(p, 'Mother-in-law', 'Father-in-law', 'In-law')
    case 'grandchild': return pronounWord(p, 'Granddaughter', 'Grandson', 'Grandchild')
  }
}
/** "Nurse manager", "In seventh grade", "Retired" */
export function doing(p: Person): string {
  if (p.atHome) return 'Stay-at-home parent'
  if (p.work) return p.work.title ?? careerById(p.work.careerId).levels[p.work.level].title
  if (p.age < 1) return 'New here'
  if (p.age < 5) return 'Not in school yet'
  if (p.kid?.school) return `Student at ${p.kid.school.name}`
  if (p.age < 18) return p.age < 6 ? 'In kindergarten' : `In ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'][Math.min(11, p.age - 6)]} grade`
  if (p.past?.now) return `Student at ${p.past.now}`
  if (p.retired !== undefined || p.kid?.retiredAt) return 'Retired'
  return p.age >= 64 || (p.age >= 60 && !p.was) || (p.age >= LOVE.retire.ask && p.work === null && !p.was) ? 'Retired' : p.work === null ? 'Between jobs' : 'Still figuring it out'
}

/** One of the lines in love.json with the blanks filled in. */
export function line(life: Life, rng: Rng, key: keyof typeof LOVE.lines, words: Record<string, string>): string {
  const text = Object.entries(words).reduce((t, [k, v]) => t.replaceAll(`{${k}}`, v), fresh(life, rng, LOVE.lines[key]))
  // A blank that opens a sentence takes a capital
  return text.replace(/([.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())
}
export function freshName(life: Life, pronoun: Pronoun, rng: Rng, list = firstNames(pronoun)): string {
  const used = new Set(life.people.map(firstName).concat(life.first))
  const left = list.filter(n => !used.has(n))
  return rng.pick(left.length ? left : list)
}
export const TIERS = LOVE.work.map(w => w.tier)
/** A real job on a real ladder, as far along as their age and drive would put them. */
export function findWork(life: Life, tier: string, age: number, drive: number, rng: Rng, only?: Record<string, number>): PersonWork {
  const careers = only ?? LOVE.work.find(w => w.tier === tier)!.careers
  const grown = Object.keys(careers).filter(k => age >= ((LOVE.starts as unknown as Record<string, number>)[k] ?? 0))
  // Too young for any of it yet, so something on the way there
  if (!grown.length) return findWork(life, 'middle', age, drive, rng)
  const id = rng.weighted(grown, k => careers[k])
  const def = careerById(id)
  const place = 1 + (cityPay(life.city) - 1) * def.cityAdjust
  if (id === 'medicine') {
    if (age < 30) return { careerId: id, level: 0, pay: 68000, title: 'Resident' }
    const s = rng.pick(SPECIALTIES)
    return { careerId: id, level: 1, pay: round(s.pay * place * rng.range(0.9, 1.1), 100), title: s.title }
  }
  const top = Math.max(0, plainTop(def) - (drive < 0.55 ? 2 : drive < 0.8 ? 1 : 0))
  const level = clamp(Math.floor((age - 22) / (8.5 - drive * 4) + rng.range(-0.5, 0.5)), 0, top)
  return { careerId: id, level, pay: round(band(def.levels[level].pay as number[], rng.range(0.25, 0.75)) * place, 100) }
}
/** Gives anyone who has none a personality, and a job if they are old enough. Old saves come through here too. */
export function settle(life: Life, p: Person): Person {
  const rng = new Rng(hash(`${life.seed}|who|${p.id}`))
  if (!p.trait) p.trait = rng.pick(LOVE.traits).id
  if (p.work === undefined && p.age >= 22 && p.role !== 'child') {
    const at = Math.max(0, TIERS.indexOf(life.wealth))
    const tier = TIERS[clamp(at + (['mother', 'father'].includes(p.role) ? 0 : rng.int(-1, 1)), 0, TIERS.length - 1)]
    p.work = p.age >= 66 ? null : findWork(life, tier, p.age, traitOf(p).drive, rng)
    if (!p.work) p.retired = clamp(61 + rng.int(0, 5), 60, p.age)
  }
  return p
}
export function meetPerson(life: Life, role: Role, pronoun: Pronoun, name: string, age: number, rel: number, more: Partial<Person> = {}): Person {
  const p = settle(life, { id: uid(life, 'per'), role, name, pronoun, age, rel: Math.round(rel), alive: true, trait: '', ...more })
  life.people.push(p)
  return p
}

/** Whoever a child of yours is married to. */
export const inLawOf = (life: Life, kid: Pick<Person, 'id'>) => life.people.find(p => p.alive && p.role === 'childlaw' && p.of === kid.id)
/** A wedding brings somebody new to the table. */
export function joinInLaw(life: Life, kid: Person, pronoun: Pronoun) {
  const rng = new Rng(hash(`${life.seed}|inlaw|${kid.id}|${kid.mate}`))
  const [lo, hi] = LOVE.inLaw.rel
  return meetPerson(life, 'childlaw', pronoun, kid.mate!, Math.max(21, kid.age + rng.int(-LOVE.inLaw.apart, LOVE.inLaw.apart)), rng.int(lo, hi), { of: kid.id })
}
/** Older saves kept only the names of the people your kids married and of some grandkids. Safe to run twice. */
export function nameFamily(life: Life) {
  for (const kid of life.people.filter(p => p.role === 'child')) {
    if (kid.alive && kid.mate && !inLawOf(life, kid)) joinInLaw(life, kid, PEOPLE.first.she.includes(firstName({ name: kid.mate })) ? 'she' : 'he')
    for (const name of new Set(kid.little ?? [])) {
      if (life.people.some(p => p.role === 'grandchild' && p.of === kid.id && firstName(p) === name)) continue
      const rng = new Rng(hash(`${life.seed}|grand|${kid.id}|${name}`))
      meetPerson(life, 'grandchild', PEOPLE.first.she.includes(name) ? 'she' : 'he', `${name} ${kid.name.split(' ').slice(1).join(' ')}`, clamp(kid.age - 29 + rng.int(-3, 3), 0, Math.max(0, kid.age - 22)), 58, { of: kid.id })
    }
  }
}

/** What pulls someone closer or pushes them away each year, on top of how you spend your time. */
export function closeness(life: Life, p: Person, effortRel = 0): number {
  const t = traitOf(p)
  if (MATES.includes(p.role) && p.own) {
    const o = p.own
    let by = placeMood(life).partner * (life.love.together ? 1 : 0.4) + t.calm + (life.love.together ? 2.2 : 1) + (p.role === 'spouse' ? 0.5 : 0) + effortRel * 0.5
    by += life.stats[t.likes] >= o.bar ? 0.8 : -1.1
    if (o.habit === 'saver') by -= ['lavish', 'star'].includes(life.lifestyle) ? 2.4 : life.lifestyle === 'comfortable' ? 0.8 : 0
    if (o.habit === 'spender' && life.lifestyle === 'frugal') by -= 1.6
    if (o.kids === 'yes' && life.love.hopes === 'no' && !kidsOf(life).length && p.age > 30) by -= 1.2
    if (o.kids === 'no' && littleOnes(life).length) by -= 0.8
    return by
  }
  if (p.role === 'child' && p.kid) return p.age >= 18 ? 1.2 : (LOVE.raise.find(r => r.id === p.kid!.raise)?.rel ?? 0) + (p.age < 6 ? 2.4 : p.age < 13 ? 1.4 : 0) - (p.kid.custody === 'theirs' ? 2 : 0) + effortRel * 0.4
  if (p.role === 'ex') return -1
  return t.calm * 0.4
}

/** One year of somebody else's life: a promotion, a layoff, a wedding, a baby. */
export function ownYear(life: Life, p: Person, rng: Rng) {
  if (p.atHome) {
    const old = isParent(p)
    if (p.age < p.atHome.until && (p.role === 'spouse' || old)) return
    const job = p.atHome.job
    if (old) startWork(life, p, { ...job }, rng, LOVE.past.why.home)
    else p.work = job
    delete p.atHome
    if (old) kinSays(life, rng, p, 'home')
    if (p.role === 'spouse') {
      const name = firstName(p)
      tell(life, 2, 'good', LOVE.career.backLine.replace('{name}', name).replace('{job}', article(doing(p))).replace('{pay}', money(job.pay)))
      news(life, 'mateBack', { name })
    }
    return
  }
  if (p.age < 22 && !p.work) return
  const name = firstName(p)
  const t = traitOf(p)
  const home = p.role === 'spouse'
  const drive = p.kid ? t.drive * 0.5 + p.kid.stats.discipline / 200 : t.drive
  if (p.work === undefined) {
    if (p.role !== 'child') settle(life, p)
    return
  }
  if (!kinYear(life, p)) jobYear(life, p, rng, name, drive, home)
  if (p.work) matches(life, p, rng, name)
}
const isParent = (p: Person) => p.role === 'mother' || p.role === 'father'
/** What the log says when a parent's own year brings news. Quiet ones stay on their page. */
export function kinSays(life: Life, rng: Rng, p: Person, what: 'laidoff' | 'back' | 'up' | 'home') {
  if (!isParent(p) || life.age < 3 || p.rel < 20) return
  const text = fresh(life, rng, HAPPEN.lines[what]).replace(/\{(\w+)\}/g, (_, k: string) => ({ role: p.role, title: inline(doing(p)), job: article(doing(p)), pay: money((p.work ?? p.was)!.pay) })[k]!)
  say(life, what === 'laidoff' ? 'bad' : 'people', text)
}
export const retire = (p: Person) => {
  p.retired = p.age
  p.pension = round(((p.work ?? p.was)?.pay ?? 0) * FAMILY.folks.pension, 100)
  p.work = null
  for (const k of ['was', 'out', 'back', 'atHome'] as const) delete p[k]
}
/** The next title on somebody's own ladder, if there is one they could reach. */
export function nextRung(p: Person): number | null {
  if (!p.work || p.work.title) return null
  const def = careerById(p.work.careerId)
  return !def.selfEmployed && p.work.level < plainTop(def) ? p.work.level + 1 : null
}
/** One step up, with the pay that comes with it. */
export function stepUp(life: Life, p: Person, rng: Rng) {
  const w = p.work!
  const def = careerById(w.careerId)
  const next = def.levels[w.level + 1]
  w.pay = Math.max(round(w.pay * 1.05, 100), round(band(next.pay as number[], rng.range(0.25, 0.6)) * (1 + (cityPay(life.city) - 1) * def.cityAdjust), 100))
  w.level++
}
/** A promotion, a layoff, a new job or the end of one. */
function jobYear(life: Life, p: Person, rng: Rng, name: string, drive: number, home: boolean) {
  if (home && mateStops(life, p)) return
  if (!p.work) {
    if (p.kid?.retiredAt || p.retired !== undefined || (!home && !p.was && p.age >= 60)) return
    // Nobody is out of work for no reason. Whoever has no last job had one
    p.was ??= findWork(life, isParent(p) ? life.wealth : 'working', p.age, drive, rng)
    p.out ??= p.age - 1
    if (!home && p.age >= 62 && !p.kid) return retire(p)
    if (p.age < 64 && (p.age - p.out >= 2 || rng.chance(0.7))) {
      startWork(life, p, { ...p.was, pay: round(p.was.pay * (p.back ?? rng.range(0.88, 1.02)), 100) }, rng, HAPPEN.why.laidoff)
      kinSays(life, rng, p, 'back')
      if (home) tell(life, 2, 'good', `${name} found work again, as ${article(doing(p))}, at ${money(p.work!.pay)} a year.`)
    }
    return
  }
  const def = careerById(p.work.careerId)
  if (!home && (p.age >= 66 || (p.age >= 62 && rng.chance(0.2)))) {
    if (p.kid) {
      p.was = p.work
      p.kid.retiredAt = p.age
      p.work = null
    } else retire(p)
    if (isParent(p)) say(life, 'people', `Your ${p.role} retired after a cake in a conference room.`)
    return
  }
  if (!def.selfEmployed && rng.chance((life.world.phase === 'recession' ? 0.045 : 0.01) * fieldMood(life, def.group).layoff)) {
    leaveWork(life, p, HAPPEN.why.laidoff)
    kinSays(life, rng, p, 'laidoff')
    if (home) {
      tell(life, 2, 'bad', `${name} was laid off. That was ${money(p.was!.pay)} a year we both counted on.`)
      news(life, 'mateLaidOff', { name })
      bump(life, 'stress', 5)
    }
    return
  }
  const old = p.work.pay
  const level = p.work.level
  const top = plainTop(def) + 1 - (drive < 0.55 ? 2 : drive < 0.8 ? 1 : 0)
  // Once they have put in the usual years, somebody hungry moves up in about four more years and somebody content in about eight
  const ready = yearsOn(p) >= usualYears(p.work.careerId, level, '')
  if (nextRung(p) !== null && p.work.careerId !== 'medicine' && level + 1 < Math.max(2, top) && rng.chance((ready ? 0.05 : 0.004) + drive * (ready ? 0.17 : 0.02))) {
    stepUp(life, p, rng)
    kinSays(life, rng, p, 'up')
    if (p.role === 'child' && p.rel >= 30) say(life, 'people', line(life, rng, 'news', { name, job: inline(doing(p)) }))
  } else if (p.work.careerId === 'medicine' && level === 0 && p.age >= 30) p.work = findWork(life, 'rich', p.age, drive, rng, { medicine: 1 })
  const c = LOVE.career
  const promoted = level !== p.work.level
  const roll = home ? stream(life, 'spouse-pay') : rng
  if (!promoted && !(home && def.selfEmployed) && roll.chance(life.world.phase === 'recession' ? c.slumpChance : c.raiseChance)) {
    const specialty = SPECIALTIES.find(s => s.title === p.work?.title)
    const scale = def.levels[level].special === 'specialtyPay' ? specialty?.pay ?? 1 : 1
    const ceiling = Math.round(def.levels[level].pay[2] * scale * (1 + (cityPay(life.city) - 1) * def.cityAdjust))
    p.work.pay = Math.max(old, Math.min(ceiling, round(old * (1 + roll.range(c.raiseLow, c.raiseHigh)), 100)))
  }
  if (home && (promoted || p.work.pay > old)) {
    const words = { name, job: inline(doing(p)), old: money(old), pay: money(p.work.pay), by: money(p.work.pay - old) }
    tell(life, 2, 'good', (promoted ? c.upLine : c.raiseLine).replace(/\{(\w+)\}/g, (_, k: keyof typeof words) => words[k]))
    news(life, promoted ? 'mateUp' : 'mateRaise', { name })
  }
}
/** Weddings and babies. */
function matches(life: Life, p: Person, rng: Rng, name: string) {
  if (!['sibling', 'friend', 'child'].includes(p.role)) return
  if (!p.mate && p.age >= 24 && p.age <= 46 && rng.chance(0.08)) {
    // You could pick up this child's life one day, so their marriage follows the same rule as yours
    const pr = rng.weighted(['she', 'he'] as const, x => (x === p.pronoun ? (p.role === 'child' ? 0 : 0.08) : 1))
    p.mate = `${freshName(life, pr, rng)} ${rng.pick(PEOPLE.last)}`
    if (p.role === 'child') {
      joinInLaw(life, p, pr)
      tell(life, 1, 'good', line(life, rng, 'childWed', { name, mate: p.mate }))
      news(life, 'childWed', { name })
      bump(life, 'happiness', 6)
    } else if (p.role === 'sibling' && p.rel >= 25) say(life, 'people', rng.chance(0.5) ? `${name} married ${p.mate}. You stood up front.` : `${name} married ${p.mate}. You caught the end of the bouquet toss with your face.`)
  } else if (p.mate && p.age <= 43 && (p.little?.length ?? 0) < 3 && rng.chance(0.13)) {
    const pr = rng.pick(['she', 'he'] as const)
    const baby = freshName(life, pr, rng)
    p.little = [...(p.little ?? []), baby]
    if (p.role === 'child') {
      meetPerson(life, 'grandchild', pr, `${baby} ${p.name.split(' ').slice(1).join(' ')}`, 0, 58, { of: p.id })
      tell(life, 1, 'good', `You are a grandparent. ${name} had a ${pronounWord({ pronoun: pr }, 'girl', 'boy', 'baby')} and named ${them({ pronoun: pr })[1]} ${baby}.`)
      news(life, 'grandchild', { name: baby })
      bump(life, 'happiness', 7)
    } else if (p.role === 'sibling' && p.rel >= 25) say(life, 'people', `${name} had a baby, ${baby}. ${life.people.some(x => x.role === 'sibling' && (x.little?.length ?? 0) > (x === p ? 1 : 0)) ? 'One more name for the birthday list.' : `That makes you ${article(life.pronoun === 'she' ? 'aunt' : life.pronoun === 'he' ? 'uncle' : 'favorite relative')}.`}`)
  }
}
export const article = (title: string) => `${/^[aeio]|^un[^i]/i.test(title) ? 'an' : 'a'} ${inline(title)}`

// ---- Money you share ----
export interface KidsBill { home: number; care: number; school: number; support: number; alimony: number; total: number }
/** What kids cost this year, plus whatever a divorce left you paying or getting. Minus means money coming in. */
export function kidsBill(life: Life): KidsBill {
  const k = LOVE.kids
  const city = cityCost(life.city)
  const mate = life.love.together ? mateOf(life) : undefined
  const watched = !life.career.job && !life.edu.current ? true : !!mate && !mate.work
  const little = littleOnes(life).sort((a, b) => b.age - a.age)
  let home = 0
  let care = 0
  little.forEach((p, i) => {
    const share = custodyShare(p)
    home += k.base * k.style[life.lifestyle] * city * (p.age >= 12 ? k.teen : 1) * (i ? 0.8 : 1) * share
    if (!watched && p.age < 12) care += LOVE.care.under5 * (p.age < 5 ? 1 : LOVE.care.after) * city * share
  })
  let school = 0
  for (const p of kidsOf(life)) if (p.kid?.school) school += Math.max(0, p.kid.school.yearly - p.kid.fund) * p.kid.school.share
  // Child support follows whoever has the kids less, or whoever earns more when it is even
  let support = 0
  const apart = little.filter(p => p.kid && p.kid.custody !== 'full')
  if (apart.length) {
    const s = LOVE.support
    const pct = s.share[Math.min(apart.length, s.share.length) - 1] / apart.length
    const mine = Math.min(life.career.job?.pay ?? 0, s.cap)
    for (const p of apart) {
      const other = life.people.find(x => x.id === p.kid!.other && x.alive)
      if (!other) continue
      const theirs = Math.min(payOf(other), s.cap)
      support += pct * (p.kid!.custody === 'theirs' ? mine : p.kid!.custody === 'mine' ? -theirs : (mine - theirs) * 0.4)
    }
  }
  const alimony = life.love.alimony && life.age <= life.love.alimony.until ? life.love.alimony.yearly : 0
  return { home, care, school, support, alimony, total: home + care + school + support + alimony }
}
/** The child tax credit, which shrinks past the income line. */
export function childCredit(life: Life, gross: number, married: boolean): number {
  const c = LOVE.credit
  const n = littleOnes(life).filter(p => p.age < 17 && custodyShare(p) >= 0.5).length
  return Math.max(0, n * c.perChild - Math.max(0, gross - (married ? c.married : c.single)) * c.off)
}
/** Hours a week your kids take. Someone at home shares it. */
export function kidHours(life: Life): number {
  const h = LOVE.kidHours
  const each = littleOnes(life).map(p => (p.age < 5 ? h.under5 : p.age < 12 ? h.under12 : h.under18) * custodyShare(p)).sort((a, b) => b - a)
  return sum(each.map((n, i) => n * (i ? h.more : 1))) * (life.love.together && mateOf(life) ? h.withPartner : 1)
}
/** Marriage puts two bank accounts together, debts included. */
export function joinMoney(life: Life, p: Person) {
  if (!p.own) return
  const { saved, debt } = p.own
  life.love.start = Math.round(netWorth(life))
  life.love.brought = saved - debt
  life.money.cash += saved * 0.4
  life.money.brokerage += saved * 0.6
  life.money.basis += saved * 0.6
  if (debt > 0) addLoan(life, 'personal', 'Debt from before the wedding', debt, 0.062, 120).whose = p.id
  p.own = { ...p.own, saved: 0, debt: 0 }
}
/** How the other half of the household feels about a big purchase. */
export function mateView(life: Life, price: number): { by: number; text: string } | null {
  const p = life.love.together ? mateOf(life) : undefined
  if (!p?.own) return null
  const income = Math.max(20000, (life.career.job?.pay ?? 0) + payOf(p))
  const size = price / income
  if (size < 0.35) return null
  const h = LOVE.habits[p.own.habit]
  const by = Math.round(h.react * clamp(size, 0.5, 1.4))
  const name = firstName(p)
  return { by, text: by < -8 ? `${name} is a saver and will not like this.` : by < 0 ? `${name} would want to talk about this first.` : `${name} is all for it.` }
}
export function mateReacts(life: Life, what: string, price: number) {
  const view = mateView(life, price)
  const p = mateOf(life)
  if (!view || !p) return
  p.rel = clamp(p.rel + view.by, 0, 100)
  const rng = stream(life, `view-${what}`)
  if (view.by < -8) say(life, 'people', line(life, rng, 'bank', { name: firstName(p), what }))
  else if (view.by > 0) say(life, 'people', line(life, rng, 'joy', { name: firstName(p), what }))
}
