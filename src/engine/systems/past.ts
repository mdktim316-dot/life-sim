// Where the people in your life went to school and worked. Made up once, kept in the save, and added to as their years go by.
import { plainTop, EXAMS, HEIRS, LOVE, NAMES, STATE_SCHOOLS, careerById, cityById, gradProgram, majorById } from '../data'
import { licensesFor } from '../firms'
import { hash, Rng } from '../rng'
import type { Life, Past, PastSchool, Person, PersonWork, Stint } from '../types'
import { band, cityPay, clamp, round } from '../util'
import { campusType, gradPlaces } from './campus'
import { employerName } from './career'
import { gradeOf } from './kids'
import { aeroSpot, isAero } from '../careers/aero'
import { TIERS, findWork, traitOf } from './people'

const P = LOVE.past
const START = HEIRS.start
export const jobTitle = (w: PersonWork) => w.title ?? careerById(w.careerId).levels[w.level].title
const programFor = (license: string) => (license === 'physician' ? 'med' : EXAMS.find(e => e.license === license)?.after?.[0])
/** What a job asks of somebody before their first day: college, and a program after it. */
export function schoolingFor(careerId: string, level: number) {
  const def = careerById(careerId)
  const licenses = licensesFor(careerId, level)
  const program = licenses.map(programFor).map(id => (id ? gradProgram(id) : undefined)).find(p => p && ['professional', 'master'].includes(p.level)) ?? (careerId === 'medicine' ? gradProgram('med') : undefined)
  const first = Math.min(...def.entries.map(x => x.level))
  const college = def.entries.filter(e => e.level === first).every(e => e.when.edu && !e.when.edu.includes('hs') && !e.when.edu.includes('associate')) || !!def.payFromMajor
  return { licenses, program, college, trade: licenses.includes('nurse') || licenses.includes('journeyman') }
}
const majorFor = (careerId: string) => (HEIRS.majors as Record<string, string>)[careerId] ?? HEIRS.majors.other
const two = (n: number) => Math.round(n * 100) / 100
/** Report-card grades from who they are. Kids you raise have real numbers behind them. */
export const schoolGpa = (p: Person, luck: number) => two(clamp(2.2 + ((p.kid ? gradeOf(p) : 44 + traitOf(p).drive * 22 + luck) - 50) * 0.052, 1.2, 4))
const own = (life: Life, p: Pick<Person, 'id'>, what: string) => new Rng(hash(`${life.seed}|past|${p.id}|${what}`))

/** What a school-age kid in the family is up to at school. */
export function k12Of(life: Life, p: Person): { name: string; gpa: number | null } | null {
  if (p.age < 5 || p.age > 17) return null
  const list = NAMES.schools.k12
  const stage = p.age < 11 ? 'elementary' : p.age < 14 ? 'middle' : 'high'
  // Brothers and sisters go to the same one
  const rng = new Rng(hash(`${life.seed}|k12|${stage}|${p.of ?? p.role}`))
  const kind = { elementary: 'Elementary', middle: 'Middle School', high: 'High' }[stage]
  const name = life.wealth === 'rich' && p.role !== 'grandchild' ? rng.pick(list.prep) : `${rng.pick(list[stage])} ${kind}`
  return { name, gpa: p.age < 6 ? null : schoolGpa(p, own(life, p, 'gpa').range(-14, 16)) }
}

const kinFirm = (p: Person) => (p.kid?.firm ? p.kid.firm.owns?.name ?? p.kid.firm.at : undefined)
function placeFor(life: Life, p: Person, w: PersonWork, rng: Rng, now = false): string {
  const kin = now ? kinFirm(p) : undefined
  if (kin) return kin
  const said = / (?:at|of) (.+)$/.exec(w.title ?? '')
  if (said) return said[1]
  const def = careerById(w.careerId)
  if (def.brand) return def.brand.replace('{first}', p.name.split(' ')[0]).replace('{last}', p.name.split(' ').slice(1).join(' '))
  if (isAero(w.careerId)) return aeroSpot(life, def, w.level, rng).employer
  const pool = def.levels[w.level]?.pool ?? rng.weighted(def.pools, x => x.weight).pool
  return employerName(pool, life.city, rng)
}
/** The years at one employer, with a title for every step up. */
function stint(careerId: string, at: string, from: number, to: number | null, low: number, high: number, last: number, final?: string): Stint {
  const def = careerById(careerId)
  const steps = [{ title: high === low && final ? final : def.levels[low].title, age: from }]
  for (let l = low + 1; l <= high; l++) steps.push({ title: l === high && final ? final : def.levels[l].title, age: clamp(Math.round(from + ((last - from) * (l - low)) / (high - low + 1)), from, last) })
  return { careerId, at, from, to, steps }
}
/** A believable working life that ends at the job they hold, or the last one they held. */
function workLife(life: Life, p: Person, w: PersonWork, began: number, end: number, open: boolean, rng: Rng): Stint[] {
  const out: Stint[] = []
  const feeder = (P.feeders as unknown as Record<string, [string, number]>)[w.careerId]
  let from = Math.min(began, end)
  const run = (careerId: string, a: number, b: number, top: number, last: boolean, final?: string) => {
    const def = careerById(careerId)
    const moves = def.selfEmployed || careerId === 'military' ? 0 : clamp(Math.round((b - a) / P.stay + rng.range(-0.7, 0.5)), 0, Math.min(P.most - 1, Math.floor((b - a) / 3)))
    const cuts = [a, ...Array.from({ length: moves }, (_, i) => clamp(Math.round(a + ((b - a) * (i + 1)) / (moves + 1) + rng.range(-1.5, 1.5)), a + 1, Math.max(a + 1, b - 1))), b]
    const levelAt = (age: number) => (b <= a ? top : Math.min(top, Math.floor((top + 0.6) * Math.pow((age - a) / (b - a), 0.75))))
    let was = ''
    const why = rng.shuffle(P.why.moved)
    for (let i = 0; i <= moves; i++) {
      const done = i === moves
      const low = i && levelAt(cuts[i]) <= top ? levelAt(cuts[i]) : 0
      const high = done ? top : Math.max(low, levelAt(cuts[i + 1]))
      let at = ''
      for (let n = 0; n < 6 && (!at || at === was); n++) at = placeFor(life, p, { careerId, level: high, pay: 0, ...(done && last && final ? { title: final } : {}) }, rng)
      // The only place in town that does this work, so it is one long stay
      if (at === was) {
        const before = out.at(-1)!
        const more = stint(careerId, at, cuts[i], done && last && open ? null : cuts[i + 1], low, high, cuts[i + 1], done && last ? final : undefined)
        before.steps.push(...more.steps.filter(s => s.title !== before.steps.at(-1)!.title))
        before.to = more.to
        if (done && last) delete before.why
        else before.why = done ? P.why.other : why[i % why.length]
        continue
      }
      was = at
      out.push({ ...stint(careerId, at, cuts[i], done && last && open ? null : cuts[i + 1], low, high, cuts[i + 1], done && last ? final : undefined), ...(done && last ? {} : { why: done ? P.why.other : why[i % why.length] }) })
    }
  }
  if (feeder && end - from >= 4 && end > feeder[1]) {
    const over = clamp(feeder[1] + rng.int(0, 3), from + 2, end - 1)
    const def = careerById(feeder[0])
    run(feeder[0], from, over, clamp(Math.floor((over - from) / 4), 0, Math.max(0, plainTop(def) - 1)), false)
    from = over
  }
  if (w.careerId === 'medicine' && w.level > 0 && end - from > 4) {
    out.push({ ...stint('medicine', employerName('hospital', life.city, rng), from, from + 4, 0, 0, from + 4), why: P.why.trained })
    from += 4
    const hospital = employerName('hospital', life.city, rng)
    out.push({ careerId: 'medicine', at: hospital, from, to: open ? null : end, steps: [{ title: jobTitle(w), age: from }] })
    return out
  }
  run(w.careerId, from, end, w.level, true, w.title)
  return out
}

/** What each title on a page paid. Works back from what they make now, so it only ever climbs to it. */
function priceStints(life: Life, list: Stint[], w: PersonWork): Stint[] {
  const mid = (careerId: string, title: string) => {
    const def = careerById(careerId)
    const l = Math.max(0, def.levels.findIndex(x => x.title === title))
    const pay = def.levels[l].special ? w.pay : band(def.levels[l].pay as number[], 0.5)
    return pay * (1 + (cityPay(life.city) - 1) * def.cityAdjust)
  }
  const rows = list.flatMap(s => s.steps.map(step => ({ s, step })))
  let after = w.pay, age = list.at(-1)?.to ?? null
  for (const [i, r] of [...rows].reverse().entries()) {
    const next = rows[rows.length - i]
    const years = Math.max(0, (next?.step.age ?? age ?? r.step.age + 3) - r.step.age)
    // The last title grew into today's pay. The ones before it paid what they pay, and never more than the next
    const end = i ? Math.min(after * 0.96, mid(r.s.careerId, r.step.title) * 1.08) : w.pay
    if (!next || next.s !== r.s) r.s.end = round(end, 100)
    r.step.pay = after = round(end / Math.pow(1.012, Math.min(years, 12)), 100)
  }
  return list
}
const PARENTS = ['mother', 'father', 'inlaw']
/** Everything up to now, for somebody who has none yet. */
function begin(life: Life, p: Person): Past {
  const rng = own(life, p, 'start')
  let gpa = schoolGpa(p, rng.range(-14, 16))
  const past: Past = { hs: gpa, school: [], work: [] }
  const k = p.kid
  const kin = kinFirm(p)
  const kept = kin ? k!.firm!.before : null
  let w = kin ? kept : p.work ?? p.was ?? p.atHome?.job ?? null
  const done = !p.work && !p.was && !p.atHome
  // Somebody who had already retired still had a job once
  if (!w && !kin && p.age >= 25) w = findWork(life, PARENTS.includes(p.role) ? life.wealth : rng.pick(TIERS.slice(0, 4)), Math.min(58, p.age - 2), traitOf(p).drive, rng)
  const state = cityById(life.city).state
  const near = STATE_SCHOOLS.filter(s => s.state === state)
  const local = () => rng.pick(near.length && rng.chance(0.7) ? near : STATE_SCHOOLS).name
  const add = (name: string, what: string, age: number, drop = 0) => past.school.push({ name, what, gpa: two(clamp(gpa - drop + rng.range(-0.15, 0.2), 2.1, 4)), age: Math.min(age, p.age) })
  const need = w ? schoolingFor(w.careerId, w.level) : null
  let began: number = START.none
  const went = !k && !!w && !need!.college && !need!.program && !need!.trade && rng.chance(w.careerId in HEIRS.majors ? P.common : P.college * traitOf(p).drive)
  // Nobody who finished college was failing high school
  if (!k && (need?.college || need?.program || went) && gpa < 2.7) past.hs = gpa = two(2.7 + (gpa - 1.2) * 0.3)
  if (k) {
    const college = k.college ?? k.degree
    if (college) add(college, k.short || campusType(college, state) === 'community' ? P.words.associate : majorById(k.major ?? majorFor(w?.careerId ?? 'other')).name, k.short ? 20 : 22)
    if (college) began = k.short ? START.trade : START.degree
    if (k.college && k.degree && k.degree !== k.college) {
      const g = LOVE.kidJobs.grad.find(x => gradPlaces(x.program).some(s => s.name === k.degree))
      const program = gradProgram(g?.program ?? 'med')!
      add(k.degree, program.name, 22 + program.years)
      began += program.years
    }
    if (k.school) past.now = k.school.name
  } else if (need && (need.college || need.program)) {
    add(local(), majorById(majorFor(w!.careerId)).name, 22)
    began = START.degree
    if (need.program) {
      const places = gradPlaces(need.program.id).filter(x => !x.top)
      const home = places.filter(x => x.state === state)
      add((places.length ? rng.pick(home.length ? home : places) : past.school[0]).name, need.program.name, 22 + need.program.years)
      began += need.program.years
    }
  } else if (w && went) {
    add(local(), majorById(majorFor(w.careerId)).name, 22)
    began = START.degree
  } else if (need?.trade) {
    began = START.trade
    const town = (NAMES.schools.community as Record<string, string>)[state]
    if (need.licenses.includes('nurse') && town) add(town, majorById('nursing').name, 20)
  }
  if (!w && !k && p.age < 23) {
    if (gpa >= 2.6 && rng.chance(P.enroll)) past.now = local()
    return past
  }
  // What they do at the family business, from the day they came in
  const joined = kin ? clamp(p.age - (life.age - k!.firm!.since), 18, p.age) : 0
  const family: Stint[] = kin && p.work ? [{ careerId: p.work.careerId, at: kin, from: joined, to: null, end: p.work.pay, steps: [{ title: jobTitle(p.work), age: joined, pay: p.work.pay }] }] : []
  if (!w) return { ...past, work: family }
  const stop = done ? k?.retiredAt ?? p.age < 60 ? Math.max(began, p.age - 1) : clamp(61 + rng.int(0, 6), began, p.age) : kept ? Math.max(began, joined) : p.age
  past.work = priceStints(life, workLife(life, p, w, began, stop, !kept && !done && !!p.work, rng), w)
  const tail = past.work.at(-1)!
  if (tail.to !== null) tail.why = kept ? P.why.family : done && p.age >= 60 ? P.why.retired : p.atHome ? P.why.home : P.why.cut
  past.work.push(...family)
  return past
}

/** Brings one person's page up to date with what their year did. */
function keep(life: Life, p: Person) {
  const h = p.past ??= begin(life, p)
  const k = p.kid
  const rng = own(life, p, `at${p.age}`)
  // School: started, finished or walked out
  if (k) {
    if (h.now && k.school?.name !== h.now) {
      const finished = k.degree === h.now || k.college === h.now
      const after = !!k.college && k.degree === h.now
      const g = after ? LOVE.kidJobs.grad.find(x => gradPlaces(x.program).some(s => s.name === h.now)) : undefined
      const row: PastSchool = { name: h.now, what: !finished ? P.words.left : after ? gradProgram(g?.program ?? 'med')!.name : k.short ? P.words.associate : majorById(k.major ?? majorFor(p.work?.careerId ?? 'other')).name, gpa: two(clamp(schoolGpa(p, 0) + rng.range(-0.2, 0.15), 2.1, 4)), age: p.age }
      h.school.push(row)
      delete h.now
    }
    if (k.school) h.now = k.school.name
  } else if (h.now && (p.age >= 22 || p.work)) {
    h.school.push({ name: h.now, what: majorById(majorFor(p.work?.careerId ?? 'other')).name, gpa: two(clamp(h.hs + rng.range(-0.2, 0.2), 2.1, 4)), age: p.age })
    delete h.now
  }
  // Work
  const open = h.work.at(-1)?.to === null ? h.work.at(-1)! : undefined
  const w = p.work
  const close = (s: Stint, why: string) => { s.to = p.age; s.why = why }
  if (!w) {
    if (open) close(open, p.atHome ? P.why.home : p.was && !k?.retiredAt ? P.why.cut : P.why.retired)
    return
  }
  const title = jobTitle(w)
  const kin = kinFirm(p)
  if (open && open.careerId === w.careerId && (!kin || open.at === kin) && (kin || open.steps.at(-1)!.title === title || !/ at |^Owner of /.test(open.steps.at(-1)!.title))) {
    if (open.steps.at(-1)!.title !== title) open.steps.push({ title, age: p.age, pay: w.pay })
    open.end = w.pay
    return
  }
  const last = h.work.at(-1)
  if (open) close(open, kin ? P.why.family : p.kid && / at /.test(open.steps.at(-1)!.title) ? P.why.back : P.why.other)
  const back = last?.why === P.why.home && last.careerId === w.careerId
  openWork(life, p, w, rng, back ? last.at : undefined)
}
function openWork(life: Life, p: Person, w: PersonWork, rng: Rng, at?: string) {
  const last = p.past!.work.at(-1)?.at
  let where = at ?? placeFor(life, p, w, rng, true)
  for (let i = 0; i < 6 && !at && where === last; i++) where = placeFor(life, p, w, rng, true)
  p.past!.work.push({ careerId: w.careerId, at: where, from: p.age, to: null, end: w.pay, steps: [{ title: jobTitle(w), age: p.age, pay: w.pay }] })
}
const closeWork = (p: Person, why: string) => { const s = p.past?.work.at(-1); if (s && s.to === null) Object.assign(s, { to: p.age, why, ...(p.work ? { end: p.work.pay } : {}) }) }
/** Somebody loses a job or walks out of one, and their page says so the same day. */
export function leaveWork(life: Life, p: Person, why: string) {
  if (!p.work) return
  p.past ??= begin(life, p)
  closeWork(p, why)
  p.was = p.work
  p.work = null
  p.out = p.age
}
/** Somebody starts somewhere new. why is what closed the job before it, if they still had one. */
export function startWork(life: Life, p: Person, w: PersonWork, rng: Rng, why: string, at?: string) {
  p.past ??= begin(life, p)
  closeWork(p, why)
  p.work = w
  for (const k of ['was', 'out', 'back', 'retired', 'pension', 'atHome'] as const) delete p[k]
  openWork(life, p, w, rng, at)
}
/** Fills in what every title on a page paid, for people from before pages kept it. */
export function fillPay(life: Life, p: Person) {
  const list = p.past?.work
  if (!list?.length || list.every(s => s.steps.every(x => x.pay !== undefined))) return
  const last = list.at(-1)!
  const def = careerById(last.careerId)
  const level = Math.max(0, def.levels.findIndex(l => l.title === last.steps.at(-1)!.title))
  priceStints(life, list, last.to === null && p.work ? p.work : p.was ?? { careerId: last.careerId, level, pay: round(band(def.levels[level].pay as number[], 0.5), 100) })
}
/** The years they have spent on the step they are on. */
export const yearsOn = (p: Person) => { const s = p.past?.work.at(-1); return s && s.to === null ? p.age - s.steps.at(-1)!.age : 2 }
/** Everybody grown gets a page, and everybody's page stays true. */
export function keepPasts(life: Life) {
  for (const p of life.people) if (p.alive && p.age >= 18) keep(life, p)
}
/** The job they hold and where. */
export const worksAt = (p: Person): string | undefined => (p.work && p.past?.work.at(-1)?.to === null ? p.past.work.at(-1)!.at : undefined)
