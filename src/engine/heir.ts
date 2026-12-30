// Playing on as a child or grandchild. The last life says who they are, and this turns that into a life of its own.
import { hoodForHome } from './systems/hoods'
import { earned, factsOf } from './plates'
export { generation, leftTo } from './lineage'
import { CITIES, FAMILY, FIRMS, HEIRS, HOMES, LOANS, LOVE, PEOPLE, SCHOOL_TYPES, SPECIALTIES, STATE_SCHOOLS, balance, careerById, carModel, carName, cityById, gradProgram } from './data'
import { hash, Rng } from './rng'
import { isAero } from './careers/aero'
import { allFirms, firmTakers, loanOf, firmFrom, firmLoanCost, mayRun, ownerWork, placesWord, takeOf, valueOf, withFirm } from './firms'
import { borrow, sync, takeOverWords } from './systems/firm'
import { schoolingFor } from './systems/past'
import type { Ancestor, Car, EduLevel, Heir, Home, Kid, Life, Person, Pronoun, Role, Setup, Stage } from './types'
import { article, doing, findWork, firstName, inLawOf, kidsOf, settle, spouseOf, them, traitOf } from './systems/people'
import { worthOf } from './systems/worth'
import { band, bump, clamp, lerp, money, netWorth, news, parentsOf, round, say, sum, tell, uid, win } from './util'
import { factoryColors } from './systems/dealers'
import { gradeOf, levelOf } from './systems/kids'
import { campusType, gradPlaces } from './systems/campus'
import { usualHomes } from './systems/economy'
import { theHome } from './systems/homes'
import { pathCard, schoolFor } from './systems/child'
import { endJob, makeOpening, refreshOpenings } from './systems/career'
import { heirsOf } from './systems/score'
import { fixPlace } from './systems/rentals'
import { enroll } from './systems/school'
import { addLoan } from './systems/loans'
import { newCar } from './systems/cars'

const H = HEIRS
const put = (text: string, words: Record<string, string | number>) => text.replace(/\{(\w+)\}/g, (_, k: string) => String(words[k]))
const lastName = (p: Person) => p.name.split(' ').slice(1).join(' ')
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T

/** Everyone whose life you could pick up now that this one is over: kids first, then grandkids, oldest first. */
export function heirsFor(life: Life): { person: Person; share: number; grand: boolean }[] {
  if (!life.dead) return []
  const shares = heirsOf(life)
  const shareOf = (p: Person) => shares.find(s => s.person.id === p.id)?.share ?? 0
  const list = (role: Role) => life.people.filter(p => p.role === role && p.alive && (role === 'child' || p.age <= H.most)).sort((a, b) => b.age - a.age)
  return [...list('child').map(person => ({ person, share: shareOf(person), grand: false })), ...list('grandchild').map(person => ({ person, share: shareOf(person), grand: true }))]
}

/** The start of that life. It holds everything it needs, so the same setup and seed always give the same life. */
export function heirSetup(life: Life, id: string): Setup {
  const pick = heirsFor(life).find(h => h.person.id === id)
  if (!pick) throw new Error('Nobody by that name is left to play as.')
  const { person, grand } = pick
  // The business is not cash, so it travels on its own
  const firm = firmFor(life, person)
  const mine = firmTakers(life).filter(t => t.who.id === id)
  const more = mine.filter(t => t.firm.id !== firm?.firm.id).map(t => ({ firm: copy(t.firm), loan: t.loan, perf: t.perf }))
  const share = pick.share - Math.min(pick.share, sum(mine.map(t => Math.round(t.equity))))
  const dead = life.dead!
  const rng = new Rng(hash(`${life.seed}|heir|${id}`))
  const you: Ancestor = { id: life.id, net: dead.finalNet, name: `${life.first} ${life.last}`, pronoun: life.pronoun, age: life.age, score: dead.score, title: dead.topTitle }
  const plate = earned(factsOf(life))[0]
  if (plate) you.plate = plate.plate
  const stats = person.kid?.stats ?? rollStats(rng)
  const [lo, hi] = H.rel.sibling
  const [low, top] = H.rel.parent
  // Not everyone in an old save has a pronoun this game still deals out
  const sex = (p: Pronoun): Pronoun => (p === 'they' ? rng.pick(['she', 'he'] as const) : p)
  const folk = (p: Person, role: Role, rel: number): Person => {
    const { kid: _kid, of: _of, own: _own, since: _since, wed: _wed, note: _note, ...rest } = copy(p)
    return { ...rest, role, rel: Math.round(rel) }
  }
  const as = (p: Pronoun): 'mother' | 'father' => (p === 'she' ? 'mother' : 'father')
  const mate = spouseOf(life)
  const people: Person[] = []
  const pay: number[] = []
  if (grand) {
    const parent = life.people.find(p => p.id === person.of)
    if (parent) {
      const was = as(sex(parent.pronoun))
      people.push({ ...folk(parent, was, rng.range(low, top)), estate: heirsOf(life).find(h => h.person.id === parent.id)?.share ?? 0 })
      if (!parent.alive && people[0].gone !== undefined) people[0].gone = Math.max(0, person.age - (life.age - people[0].gone))
      const known = inLawOf(life, parent)
      if (known) people.push(folk(known, was === 'mother' ? 'father' : 'mother', rng.range(low, top)))
      else if (parent.mate) people.push({ id: 'mate', role: was === 'mother' ? 'father' : 'mother', name: parent.mate, pronoun: was === 'mother' ? 'he' : 'she', age: Math.max(18 + person.age, parent.age + rng.int(-4, 4)), rel: rng.int(low, top), alive: true, trait: '' })
      pay.push((parent.work?.pay ?? parent.was?.pay ?? 0) * 1.6)
    }
    for (const p of life.people) if (p.role === 'grandchild' && p.of === person.of && p.id !== id && p.alive) people.push(folk(p, 'sibling', rng.range(lo, hi)))
  } else {
    people.push({ id: 'you', role: as(sex(life.pronoun)), name: you.name, pronoun: life.pronoun, age: life.age, rel: Math.round(person.rel), alive: false, gone: person.age, trait: traitFrom(life), work: null })
    const known = life.people.find(p => p.id === person.kid?.other)
    // Whoever you were married to at the end is still a parent to a child who has nobody else
    const other = known?.alive ? known : person.age < 18 && mate ? mate : known
    if (other) {
      const role: Role = as(sex(other.pronoun))
      const o = folk(other, role, rng.range(low, top))
      if (!o.alive) o.gone = Math.max(0, person.age - (life.age - (o.gone ?? life.age)))
      if (o.alive && other === mate) o.estate = heirsOf(life).find(h => h.person.id === mate.id)?.share ?? 0
      people.push(o)
    }
    // One of them may be running the business now
    const takers = firmTakers(life)
    for (const p of kidsOf(life)) if (p.id !== id) { const t = takers.find(x => x.who === p); people.push({ ...folk(p, 'sibling', rng.range(lo, hi)), ...(t ? { work: ownerWork(t.firm) } : {}) }) }
    // What the house made while they were small
    pay.push(...life.snapshots.filter(s => s.age >= life.age - person.age && s.age <= life.age - person.age + 18).map(s => s.income))
  }
  // Their own kids, if they have any
  const [near, far] = H.rel.child
  const little = grand ? [] : (person.little ?? []).map((name, i) => {
    const known = life.people.find(p => p.role === 'grandchild' && p.of === id && firstName(p) === name)
    if (known && !known.alive) return null
    return known ? folk(known, 'child', rng.range(near, far)) : { id: `little${i}`, role: 'child' as Role, name: `${name} ${lastName(person)}`, pronoun: PEOPLE.first.she.includes(name) ? 'she' as const : 'he' as const, age: clamp(person.age - 29 + rng.int(-2, 2), 0, person.age - 19), rel: rng.int(near, far), alive: true, trait: '' }
  }).filter(p => p !== null)
  const estate = Math.max(0, Math.round(netWorth(life)))
  // A car with your name on it is a gift. Anything else comes out of your share
  const gift = grand && !share
  const room = gift ? estate * H.grandCar : share
  const cars = person.age < 16 ? [] : life.garage.filter(c => !c.loanId && c.value > 0 && c.value <= room).sort((a, b) => b.value - a.value).slice(0, H.keep)
  const town = cityById(life.city).old ? CITIES.find(c => !c.old && !c.jobOnly && c.level === cityById(life.city).level)!.id : life.city
  const home = person.age < 18 || mate || town !== life.city ? null : life.homes.find(h => h.use === 'live' && !h.loanId && h.value <= share) ?? null
  const pronoun = sex(person.pronoun)
  // Somebody who never found a footing still has a last job to name
  const me = copy({ ...person, pronoun })
  if (me.kid) delete me.kid.firm
  // Older saves labeled retirees but did not record their last working year.
  if (me.kid && !me.kid.retiredAt && doing(me) === 'Retired') me.kid.retiredAt = me.age
  if (me.age >= 22 && !me.work && !me.was && !me.kid?.school) me.was = findWork(life, 'working', me.age, traitOf(me).drive, rng, LOVE.kidJobs.none as Record<string, number>)
  const from: Heir = {
    gen: (life.setup.from?.gen ?? 1) + 1, line: [...(life.setup.from?.line ?? []), you], role: grand ? (as(sex(life.pronoun)) === 'mother' ? 'grandmother' : 'grandfather') : as(sex(life.pronoun)), cause: dead.cause,
    me, ...(more.length ? { more } : {}), ...(more.length && life.holding ? { holding: life.holding.name } : {}), ...(!grand && inLawOf(life, person) ? { mate: copy(inLawOf(life, person)!) } : {}), people: [...people, ...little], portfolio: Math.min(share, Math.round(life.money.brokerage * share / Math.max(1, estate))), share: Math.round(share), estate, cars: copy(cars), home: home && copy(home), world: laterWorld(life, person.age), ...(firm ? { firm } : {}),
  }
  return {
    first: firstName(person), last: lastName(person) || life.last, pronoun, city: town, wealth: levelOf(pay.length ? sum(pay) / pay.length : 0),
    stats: { happiness: Math.round(stats.happiness), health: Math.round(stats.health), smarts: Math.round(stats.smarts), looks: Math.round(stats.looks) }, from,
  }
}
/** What happens to the business. It is already theirs, it comes to them because they work in it, or nobody does and they could keep it going. */
function firmFor(life: Life, p: Person): Heir['firm'] {
  const own = p.kid?.firm?.owns
  if (own) return { firm: copy(own), loan: p.kid!.firm!.debt ?? 0, value: valueOf(own, 60), how: 'runs' }
  const [left] = firmTakers(life).filter(t => t.who.id === p.id)
  if (left) return { firm: copy(left.firm), loan: left.loan, value: valueOf(left.firm, left.perf), how: 'left' }
  // Nobody works in any of them, so the biggest one could stay in the family
  if (firmTakers(life).length) return undefined
  const [top] = allFirms(life).sort((a, b) => valueOf(b.job.firm!, b.perf) - valueOf(a.job.firm!, a.perf))
  if (!top) return undefined
  const f = top.job.firm!
  const all = { firm: copy(f), loan: Math.round(loanOf(life, f)?.balance ?? 0), value: valueOf(f, top.perf) }
  return p.age >= 18 && p.age < H.firm.most && !p.kid?.school && !p.kid?.retiredAt && mayRun(p, f) ? { ...all, how: 'offer' } : undefined
}
const traitFrom = (life: Life) => life.setup.from?.me.trait || LOVE.traits[hash(`${life.seed}|self`) % LOVE.traits.length].id
const rollStats = (rng: Rng): Kid['stats'] => {
  const near = (n: number) => Math.round(clamp(rng.normal(n, 13), 10, 96))
  return { health: near(76), happiness: near(66), smarts: near(56), looks: near(56), discipline: near(52) }
}
/** The same economy carries on. Home prices go back to where a life this young would find them, so no family drifts out of reach. */
export function laterWorld(life: Life, age: number): Heir['world'] {
  const { homesFrom: _from, ...w } = copy(life.world)
  const back = life.age - age
  const m = HOMES.market
  w.homes = clamp(w.homes / usualHomes(life.world, life.turn), m.band[0], m.band[1]) * Math.pow(1 + m.trend, age)
  w.past = w.past.filter(p => p.age >= back).map(p => ({ ...p, age: p.age - back }))
  w.recessions = 0
  return w
}

/** Builds the years this person already lived. Runs inside newLife, on a blank life. */
export function pickUp(life: Life, from: Heir) {
  const rng = new Rng(hash(`heir|${life.seed}`))
  const me = from.me
  const adult = me.age >= 18
  life.age = me.age
  life.turn = me.age
  life.startAge = me.age
  life.world = copy(from.world)
  const discipline = me.kid?.stats.discipline ?? rng.int(38, 66)
  life.stats.discipline = clamp(discipline, 0, 100)
  if (!me.kid) life.stats.health = clamp(life.stats.health - Math.max(0, me.age - H.wear.from) * H.wear.health, 20, 100)
  life.stats.stress = adult ? 24 : 10
  if (!me.kid) life.stats.happiness = clamp(life.stats.happiness - (from.role.startsWith('grand') ? H.grief.grand : H.grief.parent), 10, 100)
  family(life, from, rng)
  if (!parentsOf(life).length) life.memory.flags.inherited = life.turn
  if (adult) grown(life, from, rng)
  else small(life, me)
  money_(life, from, rng)
  opening(life, from)
  if (adult) {
    keepsakes(life, from)
    if (from.firm?.how === 'offer') firmCard(life, from.firm)
  }
  else if (me.age >= 16) keepsakes(life, from)
  if (adult) refreshOpenings(life)
  // Whatever they already had is where they start, not something this life earned
  const b = balance(life)
  for (const n of b.milestones.net) if (netWorth(life) + from.share >= n) life.memory.flags[`net_${n}`] = life.turn
  const job = life.career.job
  if (job) life.memory.flags[`had_${job.careerId}`] = job.level
  for (const l of life.career.licenses) life.memory.flags[`had_${l}`] = 1
  life.tally.startNet = Math.round(netWorth(life))
}

function family(life: Life, from: Heir, rng: Rng) {
  const ids: Record<string, string> = {}
  for (const p of from.people) {
    const id = uid(life, 'per')
    ids[p.id] = id
    const kid = p.role === 'child'
    life.people.push(settle(life, { ...copy(p), id, ...(kid ? { kid: { other: null, from: 'birth', raise: 'steady', custody: 'full', fund: 0, stats: rollStats(new Rng(hash(`${life.seed}|own|${id}`))) } } : {}) }))
  }
  const me = from.me
  if (me.mate) {
    const [lo, hi] = H.rel.spouse
    const oldest = Math.max(-1, ...life.people.filter(p => p.role === 'child').map(p => p.age))
    // Married a year before the first kid, or some time in their late twenties or thirties
    const wed = clamp(oldest >= 0 ? me.age - oldest - 1 : 24 + rng.int(0, 12), 20, Math.max(20, me.age - 1))
    const pronoun: Pronoun = life.pronoun === 'she' ? 'he' : 'she'
    const { of: _of, ...known } = from.mate ? copy(from.mate) : { of: '', pronoun, age: Math.max(21, me.age + rng.int(-3, 3)), trait: '' }
    const mate = settle(life, { ...known, id: uid(life, 'per'), role: 'spouse', name: me.mate, rel: rng.int(lo, hi), alive: true, since: Math.max(18, wed - 2), wed })
    const t = traitOf(mate)
    mate.own = { saved: 0, debt: 0, habit: (['saver', 'even', 'spender'] as const)[rng.weighted([0, 1, 2], i => t.habit[i])], kids: me.age > 42 || oldest >= 0 ? 'open' : 'yes', bar: 50 }
    life.people.push(mate)
    Object.assign(life.love, { together: true, weddings: 1, hopes: 'no', start: from.share })
    for (const p of life.people) if (p.role === 'child') p.kid!.other = mate.id
  }
  const [lo, hi] = H.rel.friend
  for (let i = me.age < 5 ? 2 : me.age < 18 ? 1 : 0; i < 2; i++) {
    const pronoun = rng.pick(['she', 'he'] as const)
    const used = new Set(life.people.map(firstName).concat(life.first))
    const age = me.age < 23 ? Math.max(me.age < 18 ? 3 : 18, me.age + rng.int(-1, 1)) : Math.max(20, me.age + rng.int(-5, 6))
    life.people.push(settle(life, { id: uid(life, 'per'), role: 'friend', pronoun, name: `${rng.pick(PEOPLE.first[pronoun].filter(n => !used.has(n)))} ${rng.pick(PEOPLE.last)}`, age, rel: rng.int(lo, hi), alive: true, trait: '' }))
  }
}

/** A child, a grade and a teacher who has been told. */
function small(life: Life, me: Person) {
  const stage: Stage | null = me.age < 5 ? null : me.age < 11 ? 'elementary' : me.age < 14 ? 'middle' : 'high'
  if (!stage) return
  const years = me.age - { elementary: 5, middle: 11, high: 14 }[stage]
  const gpa = gpaOf(me)
  life.edu.k12 = { stage, name: schoolFor(life, stage), last: me.age > 5 ? gpa : null, gpaSum: gpa * years, gpaYears: years }
}
/** Grades from how they turned out, on the scale a report card uses. */
const gpaOf = (me: Person) => Math.round(clamp(2.2 + ((me.kid ? gradeOf(me) : 58) - 50) * 0.052, 1.2, 4) * 100) / 100

/** Where a program like this is taught: the famous ones, and the ones near home. */
const placesFor = (program: string) => gradPlaces(program).map(x => x.name)

function grown(life: Life, from: Heir, rng: Rng) {
  const me = from.me
  const { edu, career } = life
  const kid = me.kid
  const work = me.work ?? me.was ?? null
  const gpa = me.past?.hs ?? gpaOf(me)
  edu.level = 'hs'
  edu.hsGpa = gpa
  const state = cityById(life.city).state
  const collegeType = (name: string) => campusType(name, state)
  const near = STATE_SCHOOLS.filter(s => s.state === state)
  const local = () => rng.pick(near.length ? near : STATE_SCHOOLS).name
  const degree = (level: EduLevel | 'certificate', programId: string, name: string, major: string | null, age: number) => {
    edu.degrees.push({ level, schoolName: name, schoolType: programId, major, gpa: me.past?.school.find(s => s.name === name)?.gpa ?? Math.max(2.2, gpa), age: Math.min(age, me.age) })
    if (level !== 'certificate') edu.level = level
  }
  const major = kid?.major && !kid.school?.then && !kid.college ? kid.major : (H.majors as Record<string, string>)[work?.careerId ?? kid?.school?.then ?? 'other'] ?? H.majors.other

  // ---- Still in school ----
  const now = kid?.school ?? (me.past?.now && !work ? { name: me.past.now, left: Math.max(1, 22 - me.age), then: undefined } : null)
  if (now && me.age < 40) {
    const sc = now
    const next = sc.then ? LOVE.kidJobs.grad.find(g => g.career === sc.then)!.program : null
    if (next) degree('bachelor', collegeType(kid!.college ?? ''), kid!.college ?? kid!.degree ?? local(), kid!.major ?? H.majors.medicine, 22)
    const type = collegeType(sc.name)
    const total = next ? gradProgram(next)!.years : SCHOOL_TYPES.find(t => t.id === type)!.years
    const done = clamp(total - sc.left, 0, total - 1)
    const quiet = life.log.length
    life.housing = parentsOf(life).length ? 'parents' : 'roommates'
    if (next === 'med') edu.premed = true
    enroll(life, next ?? type, sc.name, next ? null : done >= 2 || type === 'community' ? H.majors[life.stats.smarts > 68 ? 'software' : 'other'] : null)
    life.log.length = quiet
    const term = edu.current!
    Object.assign(term, { year: done + 1, credits: Math.min(done * 30, term.needed - 15), gpaSum: Math.max(2.2, gpa) * done, gpaYears: done })
    life.housing = type === 'community' && !next ? life.housing : 'campus'
    if (kid?.debt) addLoan(life, 'federal', 'Federal student loans', Math.round(kid.debt), LOANS.student.undergradRate, H.loanYears * 12).status = 'school'
    return
  }
  // ---- Finished high school, and nothing since ----
  if (!work) {
    life.housing = me.age < 24 && parentsOf(life).length ? 'parents' : 'roommates'
    if (me.age < 24) return
    career.unemployedYears = 1
    return
  }

  // ---- A working life, up to today ----
  const def = careerById(work.careerId)
  const level = clamp(work.level, 0, def.levels.length - 1)
  const { licenses, program, college } = schoolingFor(work.careerId, level)
  const own = kid?.college ?? (kid?.degree && !(program && placesFor(program.id).includes(kid.degree)) ? kid.degree : null)
  let began = H.start.none
  if (program || own || college || kid?.degree) {
    const name = own ?? local()
    const type = collegeType(name)
    // A job that needs four years says more than the name on the letter
    if (type === 'community' && !program && !college) {
      degree('associate', 'community', name, major, 20)
      began = H.start.trade
    } else {
      degree('bachelor', type === 'community' ? 'in_state' : type, type === 'community' ? local() : name, major, 22)
      began = H.start.degree
    }
    if (program) {
      const lists = placesFor(program.id)
      degree(program.level as EduLevel, program.id, kid?.degree && lists.includes(kid.degree) ? kid.degree : lists.length ? rng.pick(lists) : name, program.major ?? null, 22 + program.years)
      began += program.years
    }
  } else if (licenses.includes('nurse') || licenses.includes('journeyman')) began = H.start.trade
  const years = Math.max(0, (kid?.retiredAt ?? me.age) - began)
  const doctor = work.careerId === 'medicine'
  const specialty = doctor ? (SPECIALTIES.find(s => s.title === work.title) ?? rng.pick(SPECIALTIES)) : null
  if (specialty) {
    edu.specialty = specialty.id
    edu.boards = specialty.bar + 6
  }
  career.licenses = licenses
  if (licenses.includes('cpa')) for (const id of ['FAR', 'AUD', 'REG', 'TCP']) career.cpa.passed[id] = 80
  const stay = clamp(rng.int(1, 4), 0, years)
  career.expYears = years
  career.exp[def.group] = years
  const asked = Math.max(0, ...def.levels.slice(0, level + 1).map(l => (l.needs?.hard as Record<string, number> | undefined)?.[def.group] ?? 0))
  career.hard[def.group] = Math.min(years, Math.max(asked, Math.round(years * clamp((life.stats.discipline - 40) / 90, 0, 0.6))))
  career.perf = Math.round(clamp(52 + (life.stats.discipline - 50) * 0.35 + rng.range(-5, 5), 38, 80))
  edu.network = clamp(edu.network + years, 0, 70)
  career.earnings = Array.from({ length: years }, (_, i) => Math.round(work.pay * lerp(0.6, 1, years < 2 ? 1 : i / (years - 1))))
  const o = makeOpening(life, def, level, rng, specialty?.id ?? null)
  if (me.work) {
    const resident = doctor && level === 0
    // A title at an aerospace company belongs to its own ladder
    const title = resident || !work.title || doctor || isAero(def.id) ? o.title : work.title
    career.job = {
      careerId: def.id, level: o.level, title, employer: o.employer, pool: o.pool, pay: Math.round(work.pay), yearsAtLevel: stay, years: resident ? Math.min(years, specialty!.years - 1) : Math.max(stay, Math.min(years, stay + level * 3)),
      startAge: 0, boss: `${rng.pick(PEOPLE.first[rng.pick(['she', 'he'] as const)])} ${rng.pick(PEOPLE.last)}`, stressShift: o.stressShift, specialty: specialty?.id ?? null,
    }
    career.job.startAge = me.age - career.job.years
    if (from.firm && from.firm.how !== 'offer') theFirm(life, from.firm)
    else if (def.selfEmployed) {
      career.job.firm = firmFrom(def.id, level, o.employer, Math.round(work.pay), career.job.years)
      sync(life)
    }
    career.peakPay = career.job.pay
    life.memory.flags[`held_${def.id}`] = level
  } else {
    const to = kid?.retiredAt ?? me.age
    career.history.push({ title: o.title, employer: o.employer, careerId: def.id, from: Math.max(18, to - Math.max(1, years)), to, lastPay: Math.round(work.pay), why: kid?.retiredAt ? 'Retired' : 'Laid off' })
    if (kid?.retiredAt) {
      career.retired = true
      career.retiredAge = to
    } else career.unemployedYears = 1
  }
  before(life, me)
  life.housing = def.id === 'military' && me.work && !me.mate ? 'barracks' : me.age < 23 && !me.mate && parentsOf(life).length ? 'parents' : me.age < 27 && !me.mate ? 'roommates' : 'alone'
}

/** The jobs their page already lists are the ones on their resume. */
function before(life: Life, me: Person) {
  const { career } = life
  const rows = me.past?.work ?? []
  if (!rows.length) return
  const last = rows.at(-1)!
  const job = career.job
  if (job && last.to === null && !job.firm && !isAero(job.careerId)) {
    job.employer = last.at
    if (job.careerId !== 'medicine' || job.level > 0) job.years = Math.max(job.yearsAtLevel, me.age - last.from)
    job.startAge = me.age - job.years
  }
  career.history = rows.filter(r => r.to !== null).map(r => {
    const levels = careerById(r.careerId).levels
    const title = r.steps.at(-1)!.title
    const level = Math.max(0, levels.findIndex(l => l.title === title))
    return { title, employer: r.at, careerId: r.careerId, from: r.from, to: r.to!, lastPay: r === last && !job && me.was ? Math.round(me.was.pay) : round(band(levels[level].pay as number[], 0.4), 100), why: r.why ?? 'Changed jobs' }
  })
}

/** The family business, on the first day it is yours to run. */
function theFirm(life: Life, left: NonNullable<Heir['firm']>, loan = left.loan) {
  const job = life.career.job!
  const f = copy(left.firm)
  job.firm = f
  job.employer = f.name
  for (const k of ['opened', 'last', 'bids', 'open', 'books', 'called'] as const) delete f[k]
  sync(life)
  // Being in the building all these years counts for something
  const def = careerById(f.careerId)
  const asked = Math.max(0, ...def.levels.slice(0, job.level + 1).map(l => (l.needs?.hard as Record<string, number> | undefined)?.[def.group] ?? 0))
  life.career.hard[def.group] = Math.max(life.career.hard[def.group] ?? 0, asked)
  if (loan > 0) borrow(life, loan)
  const from = life.setup.from!
  for (const x of left.how === 'offer' ? [] : from.more ?? []) {
    const g = copy(x.firm)
    for (const k of ['opened', 'last', 'bids', 'open', 'books', 'called'] as const) delete g[k]
    life.firms.push({ perf: x.perf, job: { careerId: g.careerId, level: 0, title: '', employer: g.name, pool: 'any', pay: 0, yearsAtLevel: 0, years: 0, startAge: life.age, boss: '', stressShift: 0, specialty: null, firm: g } })
    withFirm(life, g.id, () => { sync(life); if (x.loan > 0) borrow(life, x.loan) })
  }
  if (from.holding && life.firms.length) life.holding = { name: from.holding, since: life.age, cash: 0, open: { age: life.age, was: 0, cash: 0, moved: 0, putIn: 0, out: 0, fee: 0 }, books: [] }
}
/** Savings, loans, credit and something to drive, about where their work and habits would have put them. */
function money_(life: Life, from: Heir, rng: Rng) {
  const me = from.me
  const m = life.money
  const job = life.career.job
  const pay = job?.pay ?? me.was?.pay ?? 0
  const years = life.career.expYears
  if (me.age < 18) {
    m.cash = me.kid?.saved ?? 0
    const held = from.share + Math.round(me.kid?.fund ?? 0)
    if (held > 0) m.trust = held
    return
  }
  // The same numbers the People screen showed, and marriage puts two bank accounts together
  const mine = worthOf(me)
  const mate = from.mate && worthOf(from.mate)
  const saved = mine.saved - Math.round(me.kid?.saved ?? 0) + (mate?.saved ?? 0)
  m.k401 = round(saved * H.save.retire, 100)
  m.cash = round(saved * H.save.cash + (years ? 1500 : 400), 100) + Math.round(me.kid?.saved ?? 0)
  m.brokerage = round(saved * (1 - H.save.retire - H.save.cash), 100)
  m.basis = round(m.brokerage * 0.7, 100)
  const [base, step, top] = H.save.credit
  life.credit = Math.round(Math.min(top, base + years * step))
  const left = me.kid?.debt ? mine.debt / me.kid.debt : 0
  if (!life.edu.current && left > 0) {
    const grad = life.edu.degrees.length > 1
    const loan = addLoan(life, grad ? 'grad' : 'federal', grad ? 'Graduate student loans' : 'Federal student loans', mine.debt, grad ? LOANS.student.gradRate : LOANS.student.undergradRate, Math.max(12, Math.round(left * H.loanYears * 12)))
    // Nobody pays a loan down on a resident's salary
    if (job && job.careerId === 'medicine' && job.level === 0) loan.status = 'school'
  }
  if (job && !['barracks', 'parents'].includes(life.housing)) {
    const model = carModel(rng.pick(FAMILY.firstCar.cars[pay > H.cars.nice ? 'nice' : pay > H.cars.family ? 'family' : 'old']))
    life.garage.push(newCar(life, model.id, { color: rng.pick(factoryColors(model.id, false)), history: [{ age: life.age, text: 'Already yours' }] }))
  }
  m.cash += from.share + Math.round(me.kid?.fund ?? 0)
  fixPlace(life)
}

/** The first page of the log: who died, where you are and what reached you. */
function opening(life: Life, from: Heir) {
  const L = H.lines
  const you = from.line.at(-1)!
  const words = { role: from.role, parent: you.name, cause: from.cause, at: you.age, age: life.age, city: cityById(life.city).name }
  tell(life, 1, 'people', put(L.died, words))
  const folks = parentsOf(life)
  const other = folks[0]
  const grand = from.role.startsWith('grand')
  const job = life.career.job
  const text = life.age < 18 ? put(L.small, { ...words, home: other ? put(grand ? L.still : L.with, { parent: folks.length > 1 ? 'parents' : other.role }) : L.aunt }) : life.edu.current ? put(L.student, { ...words, school: life.edu.current.schoolName }) : job ? put(L.work, { ...words, job: article(job.title) }) : life.age < 24 ? put(L.grown, words) : put(life.career.retired ? L.retired : L.idle, words)
  say(life, 'info', text)
  if (from.share > 0) tell(life, 4, 'money', put(life.age < 18 ? L.trust : L.share, { amount: money(from.share) }))
  else say(life, 'info', grand ? L.grand : from.estate ? L.excluded : L.nothing)
  if (from.firm && from.firm.how !== 'offer') tell(life, 2, 'good', put(from.firm.how === 'left' ? FIRMS.lines.takeOver : L.firm, takeOverWords(from.firm.firm)))
  if (from.me.kid?.fund) say(life, 'money', put(life.age < 18 ? L.fundTrust : L.fundCash, { amount: money(from.me.kid.fund) }))
  const owed = sum(life.money.loans.map(l => l.balance))
  if (owed > 0) say(life, 'money', put(L.loan, { amount: money(owed) }))
  if (life.age >= 18 && life.age < 24 && !job && !life.edu.current && !from.me.was) pathCard(life)
}

/** One thing out of the house, if there is one worth keeping. It goes in front of everything else. */
function keepsakes(life: Life, from: Heir) {
  const portfolio = life.age >= 18 ? from.portfolio ?? 0 : 0
  if (!from.cars.length && !from.home && !portfolio) return
  const C = H.card
  const grand = !from.share
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'keepsake', title: put(C.title, { role: from.role }), text: grand ? C.grand : C.share,
    options: [
      ...(from.home ? [{ id: 'home', label: put(C.home, { name: theHome(from.home.name) }), detail: put(C.homeNote, { value: money(from.home.value) }) }] : []),
      ...from.cars.map((c, i) => ({ id: `car${i}`, label: put(C.car, { name: carName(c.modelId) }), detail: put(C.carNote, { miles: Math.round(c.miles).toLocaleString('en-US'), value: money(c.value) }) })),
      ...(portfolio ? [{ id: 'invest', label: put(H.invest, { amount: money(portfolio) }), detail: put(C.sellNote, { amount: money(from.share - portfolio) }) }] : []),
      { id: 'sell', label: grand ? C.grandSell : C.sell, detail: grand ? C.grandSellNote : put(C.sellNote, { amount: money(from.share) }) },
    ],
    data: { cars: copy(from.cars), home: copy(from.home), role: from.role, grand },
  })
}
export function resolveKeepsake(life: Life, option: string, data: Record<string, unknown>) {
  const C = H.card
  const { role, grand } = data as { role: Heir['role']; grand: boolean }
  const history = [{ age: life.age, text: put(C.history, { role }) }]
  const pay = (value: number) => {
    // Under 18 the share is still in the trust
    if (life.money.trust) life.money.trust = Math.max(0, life.money.trust - value)
    else life.money.cash -= Math.min(life.money.cash, value)
  }
  if (option === 'invest') {
    const amount = life.setup.from!.portfolio!
    pay(amount)
    life.money.brokerage += amount
    life.money.basis += amount
    say(life, 'money', put(H.invested, { amount: money(amount) }))
    return
  }
  if (option === 'home') {
    const home = data.home as Home
    pay(home.value)
    life.homes.push({ ...copy(home), hood: home.hood ?? hoodForHome(home), id: uid(life, 'home'), boughtAge: life.age, paid: home.value, put: 0, lived: 0, use: 'live', loanId: null, values: [[life.age, Math.round(home.value)]], history: [...home.history.slice(-3), ...history] })
    life.housing = 'own'
    tell(life, 1, 'home', put(C.keptHome, { name: theHome(home.name) }))
    bump(life, 'happiness', 6)
    return
  }
  if (option.startsWith('car')) {
    const car = (data.cars as Car[])[Number(option.slice(3))]
    if (!grand) pay(car.value)
    life.garage.unshift({ ...copy(car), id: uid(life, 'car'), boughtAge: life.age, paid: 0, spent: 0, loanId: null, history: [...car.history.slice(-3), ...history] })
    const name = carName(car.modelId)
    tell(life, 1, 'car', put(C.keptCar, { role, name, them: them(you(life))[1] }))
    win(life, `Kept your ${role}'s ${name}`, 30)
    bump(life, 'happiness', 6)
    return
  }
  say(life, 'choice', grand ? C.grandSold : C.sold)
}
const you = (life: Life) => life.setup.from!.line.at(-1)!

/** What it takes to keep it: the others get their part, out of your share first and then on a loan. */
function buyOut(life: Life, left: NonNullable<Heir['firm']>) {
  const worth = Math.max(0, left.value - left.loan)
  const paid = Math.min(worth, life.setup.from!.share, Math.max(0, life.money.cash))
  const loan = left.loan + worth - paid
  const yearly = loan > 0 ? firmLoanCost(loan) : 0
  return { worth, paid, loan, borrowed: worth - paid, yearly, take: takeOf(left.firm), ok: yearly * H.firm.cover <= takeOf(left.firm) }
}
function firmCard(life: Life, left: NonNullable<Heir['firm']>) {
  const C = H.firm
  const q = buyOut(life, left)
  const words = { firm: left.firm.name, role: life.setup.from!.role, places: placesWord(left.firm), take: money(q.take), paid: money(q.paid), loan: money(q.loan), yearly: money(q.yearly) }
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'firm', title: put(C.title, words), text: put(C.text, words),
    options: [
      { id: 'run', label: put(C.run, words), detail: put(q.loan > 0 ? C.runLoan : C.runNote, words), ...(q.ok ? {} : { disabled: put(C.tooMuch, words) }) },
      { id: 'sell', label: C.sell, detail: life.career.job ? put(C.sellNote, { job: life.career.job.employer }) : C.sellIdle },
    ],
    data: {},
  })
}
export function resolveFirm(life: Life, option: string) {
  const C = H.firm
  const left = life.setup.from!.firm!
  const name = left.firm.name
  if (option !== 'run') return void say(life, 'choice', put(C.sold, { firm: name }))
  const q = buyOut(life, left)
  const rng = new Rng(hash(`firm|${life.seed}`))
  if (life.career.job) endJob(life, 'Quit')
  life.money.cash -= q.paid
  const def = careerById(left.firm.careerId)
  const o = makeOpening(life, def, 0, rng, null)
  life.career.job = {
    careerId: def.id, level: 0, title: '', employer: name, pool: o.pool, pay: 0, yearsAtLevel: 0, years: 0, startAge: life.age,
    boss: `${rng.pick(PEOPLE.first[rng.pick(['she', 'he'] as const)])} ${rng.pick(PEOPLE.last)}`, stressShift: 0, specialty: null,
  }
  Object.assign(life.career, { retired: false, unemployedYears: 0 })
  theFirm(life, left, q.loan)
  tell(life, 1, 'good', put(FIRMS.lines.bought, takeOverWords(left.firm)))
  if (q.borrowed > 0) tell(life, 3, 'money', put(FIRMS.lines.owes, { amount: money(q.borrowed) }))
  // What you paid with can not also buy the house
  const card = life.pending.find(p => p.kind === 'keepsake')
  if (card && q.paid > 0) {
    const rest = life.setup.from!.share - q.paid
    const from = life.setup.from!
    const cost = (id: string) => (id === 'home' ? from.home!.value : id === 'invest' ? from.portfolio! : id.startsWith('car') ? from.cars[Number(id.slice(3))].value : 0)
    card.options = card.options.filter(x => cost(x.id) <= rest)
    if (card.options.length < 2) life.pending = life.pending.filter(p => p !== card)
  }
  refreshOpenings(life)
}

/** Money left to someone under 18 grows a little and waits for their birthday. */
export function trustYear(life: Life) {
  const m = life.money
  if (m.trust === undefined) return
  m.trust = Math.round(m.trust * (1 + H.trust.rate + life.world.stock * H.trust.stock))
  if (life.age < 18) return
  const amount = m.trust
  delete m.trust
  if (amount < 1) return
  m.cash += amount
  tell(life, 4, 'money', put(H.lines.opened, { role: life.setup.from?.role ?? 'family', amount: money(amount) }))
  news(life, 'trust', { amount: money(amount) })
}
export const familyLine = (life: Life): Ancestor[] => life.setup.from?.line ?? []
