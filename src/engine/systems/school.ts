import { AERO, CLUBS, FAMILY, GRAD_PROGRAMS, LOANS, MAJORS, NAMES, SCHOOLS, SCHOOL_EDGE, SCHOOL_TIERS, STATE_SCHOOLS, balance, careerById, cityById, clubById, gradProgram, knownFor, majorById, programName, schoolType, type GradProgram, type StateSchool, type TestId } from '../data'
import type { Enrollment, Hours, Life, SchoolOffer, Study, TeamWork } from '../types'
import { big, bump, clamp, inline, eduRank, money, parentsOf, say, sum, uid, win, tell, news } from '../util'
import { hash, Rng, stream } from '../rng'
import { campusYear, collegeDegree, currentGpa } from '../cond'
import { atLeast, gpaText, judge, missingLine, must, whole, type Need, type Standing } from '../req'
import { addStudentLoan, startRepayment } from './loans'
import { boardsAndRank, matchDay } from '../careers/medicine'
import { employerName, graduationCard, refreshOpenings } from './career'
import { aeroSpot } from '../careers/aero'
import { charge } from './wallet'
import { landOn } from './homes'
import { partPay } from './hiring'
import { goodbyeCampus, meetRoommate, newScene, socialGrades, socialYear } from './social'
import { staying, teamGrades, teamSeason } from './sport'
import { schoolFits } from '../paths'
import { condNeeds } from '../standing'
import { examsAfter } from '../careers/license'

export const family = (life: Pick<Life, 'wealth'>) => FAMILY.levels[life.wealth]
export const inSchoolNow = (life: Life) => !!life.edu.current || !!life.edu.k12
/** Middle school is where effort starts to count. */
export const canChooseStudy = (life: Life) => !!life.edu.current || (!!life.edu.k12 && life.edu.k12.stage !== 'elementary')
export const highSchoolGpa = (life: Life) => {
  const k = life.edu.k12
  return k ? (k.gpaYears ? k.gpaSum / k.gpaYears : (k.last ?? 0)) : (life.edu.hsGpa ?? 0)
}

/** Where your grades are heading this year with the choices you have made. Effort sets the level, smarts shades it. */
export function gradeTarget(life: Life, over: { study?: Study; tutor?: boolean; hours?: Hours; work?: TeamWork } = {}): number {
  const c = balance(life).school
  const { edu } = life
  const plan = c.study[over.study ?? edu.study]
  const hard = (over.study ?? edu.study) === 'hard'
  const now = edu.current
  const grad = now ? gradProgram(now.programId) : undefined
  const load = !now ? 0 : grad ? (now.programId === 'med' ? 0.3 : now.level === 'professional' ? 0.22 : 0.1) : (now.major ? majorById(now.major).hard : 0.1) + (edu.premed ? 0.1 : 0)
  const place = now ? (grad ? 0 : schoolType(now.programId).tuning.gradeEase * 0.5) : family(life).schoolBoost * (hard ? 0.4 : 1)
  let g = plan.base + life.stats.smarts * plan.smarts + place - load * plan.hardness - Math.max(0, life.stats.stress - 70) * c.stressDrag * (hard ? 0.4 : 1)
  if (over.tutor ?? edu.tutor) g += c.tutor * tutorDeal(life).strength
  if ((over.hours ?? edu.hours) === 'lots') g += c.manyHours * (hard ? 0.5 : 1)
  g += socialGrades(life) + teamGrades(life, { work: over.work })
  return clamp(g, 0.3, 4)
}
/** Families with less get the free program after school. It helps, just not as much. */
export function tutorDeal(life: Life): { cost: number; strength: number; name: string } {
  if (life.edu.current) return { cost: 900, strength: 1, name: 'A tutor' }
  const f = family(life)
  if (f.covers < 0.5) return { cost: 0, strength: 0.6, name: 'Free tutoring after school' }
  return { cost: Math.round(FAMILY.teen.tutorCost * (1 - f.covers)), strength: 1, name: 'A private tutor' }
}
/** Which kind of school you are in, for what is on offer there. */
export const currentPlace = (life: Life) => (life.edu.k12 ? life.edu.k12.stage : life.edu.current ? (life.edu.current.programId === 'med' ? 'med' : 'college') : '')
export const clubsOpen = (life: Life) => {
  const where = currentPlace(life)
  // Greek life is for undergrads
  return CLUBS.filter(c => c.where.includes(where) && (c.id !== 'greek' || campusYear(life) > 0) && (!c.needs?.major || c.needs.major.includes(life.edu.current?.major ?? '')))
}
export const clubCost = (life: Life, id: string) => Math.round(clubById(id).cost * (life.edu.k12 ? 1 - Math.max(family(life).covers, family(life).covers < 0.5 ? 1 : 0) : 1))

/** The year's effort outside of grades: clubs, tutoring and hours. Shared by kids and college students. */
export function effortYear(life: Life) {
  const { edu } = life
  const plan = balance(life).school.study[edu.study]
  bump(life, 'smarts', (100 - life.stats.smarts) * plan.grow)
  bump(life, 'discipline', plan.discipline * (life.stats.discipline > 80 ? 0.3 : 1))
  if (edu.tutor) charge(life, Math.min(life.money.cash, tutorDeal(life).cost))
  if (edu.club) {
    const club = clubById(edu.club)
    for (const [k, by] of Object.entries(club.fx)) bump(life, k as keyof Life['stats'], (by as number) * (life.stats[k as keyof Life['stats']] > 85 ? 0.4 : 1))
    edu.network = clamp(edu.network + (club.network ?? 0), 0, 100)
    life.tally.impact += club.impact ?? 0
    edu.research += club.research ?? 0
    if (club.hands) life.memory.flags.aero_hands = (life.memory.flags.aero_hands ?? 0) + 1
    edu.clubYears++
    charge(life, Math.min(life.money.cash, clubCost(life, edu.club)))
  }
  if (life.sport.team) {
    teamSeason(life)
    if (!edu.club) edu.clubYears++
  }
  if (!clubsOpen(life).some(c => c.id === edu.club)) edu.club = null
  socialYear(life, stream(life, 'social'))
}

// ---- Tests ----
export function satEstimate(life: Life): number {
  const e = SCHOOLS.exams.sat
  const tries = Math.min(life.edu.satTries, e.maxRetakes)
  return Math.round(clamp(e.base + life.stats.smarts * e.smarts + (highSchoolGpa(life) - 2) * e.gpa + (life.edu.study === 'hard' ? e.hard : 0) + (life.edu.tutor ? e.tutor * tutorDeal(life).strength : 0) + tries * e.retake, 400, 1600) / 10) * 10
}
export const canTakeSat = (life: Life): string | null =>
  life.age < 15 ? 'You can take the SAT from 15 on.' : life.edu.degrees.some(d => d.level === 'bachelor') ? 'You are past needing the SAT.' : life.edu.tried.sat === life.turn ? 'One sitting a year. You can take it again next year.' : null
export function takeSat(life: Life): string | null {
  const no = canTakeSat(life)
  if (no) return no
  const e = SCHOOLS.exams.sat
  const score = Math.round(clamp(stream(life, 'sat').normal(satEstimate(life), e.noise), 400, 1600) / 10) * 10
  life.edu.tried.sat = life.turn
  life.edu.satTries++
  if (family(life).covers >= 0.5 || !life.edu.k12) charge(life, Math.min(life.money.cash, e.fee * (life.edu.k12 ? 0 : 1)))
  const best = life.edu.sat
  life.edu.sat = Math.max(score, best ?? 0)
  say(life, best === null || score > best ? 'good' : 'school', `You took the SAT and scored ${score}.${best === null ? '' : score > best ? ` That beats your ${best}.` : ` Schools will still see your ${best}.`}`)
  return null
}
export const canStudyMcat = (life: Life) => {
  const now = life.edu.current
  return life.edu.premed && ((now?.level === 'bachelor' && now.credits >= 60) || (!!collegeDegree(life) && !life.edu.current)) && !life.career.licenses.includes('physician')
}
export function mcatEstimate(life: Life, studying = life.edu.studyMcat): number {
  const e = SCHOOLS.exams.mcat
  const gpa = collegeDegree(life)?.gpa ?? currentGpa(life)
  const hard = !life.edu.current || life.edu.study === 'hard'
  return Math.round(clamp(e.base + life.stats.smarts * e.smarts + (gpa - 3) * e.gpa + (studying && hard ? e.hard : studying ? e.hard * 0.4 : 0) + (life.edu.tutor ? e.tutor : 0) + Math.min(life.edu.mcatTries, e.maxRetakes) * e.retake - (life.career.job ? 1 : 0), 472, 528))
}
export function takeMcat(life: Life) {
  if (!life.edu.studyMcat || !canStudyMcat(life)) return
  const e = SCHOOLS.exams.mcat
  const score = Math.round(clamp(stream(life, 'mcat').normal(mcatEstimate(life), e.noise), 472, 528))
  const before = life.edu.mcat
  life.edu.mcat = Math.max(score, before ?? 0)
  life.edu.mcatTries++
  life.edu.studyMcat = false
  charge(life, e.fee)
  const need = gradProgram('med')!.needs.mcat!
  say(life, score >= need ? 'good' : 'school', `You sat for the MCAT and scored ${score}.${before && score <= before ? ` Schools will still see your ${before}.` : score >= need + 6 ? ' That is a strong score anywhere.' : score >= need ? ' That is enough for medical school.' : ` Medical schools start at ${need}. Each retake gets easier.`}`)
  bump(life, 'stress', 6)
}
// ---- LSAT, GMAT and DAT: one shared set of rules ----
/** The program your path leads to, if it wants a test you could sit for now. */
export const testAhead = (life: Life): GradProgram | null => {
  const p = life.edu.path ? gradProgram(life.edu.path) : undefined
  const now = life.edu.current
  if (!p?.test || now?.programId === p.id || life.edu.degrees.some(d => d.schoolType === p.id)) return null
  return (now?.level === 'bachelor' && now.credits >= 60) || (!now && !!collegeDegree(life)) ? p : null
}
export const testInfo = (id: TestId) => SCHOOLS.exams[id]
export function testEstimate(life: Life, id: TestId, studying = life.edu.studyTest === id): number {
  const e = testInfo(id)
  const gpa = collegeDegree(life)?.gpa ?? currentGpa(life)
  const hard = !life.edu.current || life.edu.study === 'hard'
  const raw = e.base + life.stats.smarts * e.smarts + (gpa - 3) * e.gpa + (studying ? e.hard * (hard ? 1 : 0.4) : 0) + (life.edu.tutor ? e.tutor : 0) + Math.min(life.edu.tests[id]?.tries ?? 0, e.maxRetakes) * e.retake
  return Math.round(clamp(raw, e.min, e.max) / e.step) * e.step
}
export function takeTest(life: Life) {
  const id = life.edu.studyTest as TestId | null
  life.edu.studyTest = null
  if (!id || testAhead(life)?.test !== id) return
  const e = testInfo(id)
  const score = Math.round(clamp(stream(life, id).normal(testEstimate(life, id, true), e.noise), e.min, e.max) / e.step) * e.step
  const before = life.edu.tests[id]
  life.edu.tests[id] = { best: Math.max(score, before?.best ?? 0), tries: (before?.tries ?? 0) + 1 }
  charge(life, e.fee)
  const need = testAhead(life)!.needs.test!
  say(life, score >= need ? 'good' : 'school', `You took the ${e.name} and scored ${score}.${before && score <= before.best ? ` Schools will still see your ${before.best}.` : score >= need ? ' That is enough to get in somewhere.' : ` Schools start at ${need}. Each retake gets easier.`}`)
  bump(life, 'stress', 4)
}
export function gedStanding(life: Life): Standing {
  const score = Math.round(clamp(130 + life.stats.smarts * 0.22 + highSchoolGpa(life) * 1.5 + (life.memory.flags.ged_tries ?? 0) * 4, 100, 200))
  return judge([must('Age', life.age >= 16, String(life.age), undefined, '16'), atLeast('Practice score', 145, score, 6, whole, 'Every try teaches you the test.')])
}

// ---- Choosing a school ----
export interface College { id: string; programId: string; name: string; gpa: number; sat: number; clubs: number; mcat: number; test?: number; cost: number; known?: string; /** On the list because it is known for aerospace, not because it is close */ far?: true }
/** Where you pay in-state prices: where you live, and where you grew up if you are still young. */
export const homeStates = (life: Life) => [...new Set([cityById(life.city).state, ...(life.age < 25 ? [cityById(life.setup.city).state] : [])])]
/** The schools on your list. The same seed and home city always give the same ones. */
export function colleges(life: Life): College[] {
  const rng = new Rng(hash(`colleges|${life.seed}`))
  const s = NAMES.schools
  const home = homeStates(life)
  const make = (programId: string, name: string, i: number): College => {
    const n = schoolType(programId).needs
    return { id: `${programId}|${name}`, programId, name, gpa: n ? Math.min(3.95, Math.round((n.gpa + SCHOOLS.spread.gpa[i]) * 100) / 100) : 0, sat: n ? n.sat + SCHOOLS.spread.sat[i] : 0, clubs: n?.clubs ?? 0, mcat: 0, cost: 1 + (programId === 'ivy' ? 0 : SCHOOLS.spread.cost[i]) }
  }
  const state = (programId: string, school: StateSchool, i: number): College => ({ ...make(programId, school.name, 0), ...SCHOOL_TIERS[school.tier], cost: 1 + SCHOOLS.spread.cost[i % 3], known: school.words })
  // Schools people cross the country for, if they want to build airplanes and rockets
  const flying = AERO.schools.list.filter(x => !STATE_SCHOOLS.some(p => p.name === x.name && home.includes(p.state))).map(x => { const p = STATE_SCHOOLS.find(q => q.name === x.name); return p ? state('out_state', p, 0) : { ...make(x.type, x.name, 0), known: x.words } })
  const away = rng.shuffle(STATE_SCHOOLS.filter(x => !home.includes(x.state)))
  const all = [
    make('community', (s.community as Record<string, string>)[home[0]], 0), ...STATE_SCHOOLS.filter(x => home.includes(x.state)).sort((a, b) => a.tier - b.tier).map((x, i) => state('in_state', x, i)),
    ...[1, 2, 3].map((tier, i) => state('out_state', away.find(x => x.tier === tier)!, i)),
    ...rng.shuffle([...s.private]).slice(0, 3).map((n, i) => make('private', n, i)), ...rng.shuffle([...s.ivy]).slice(0, 3).map((n, i) => make('ivy', n, i)),
  ]
  return [...all, ...flying.filter(x => !all.some(c => c.name === x.name)).map(x => ({ ...x, far: true as const }))]
}
export function gradSchools(life: Life): College[] {
  const rng = new Rng(hash(`medschools|${life.seed}`))
  const med = gradProgram('med')!.needs
  const state = homeStates(life)[0]
  const names = [(NAMES.schools.stateMedical as Record<string, string>)[state], ...rng.shuffle([...NAMES.schools.medical]).slice(0, 2)]
  const out: College[] = names.map((name, i) => ({ id: `med|${name}`, programId: 'med', name, gpa: med.gpa + SCHOOLS.medSpread.gpa[i], sat: 0, clubs: 0, mcat: med.mcat! + SCHOOLS.medSpread.mcat[i], cost: 1 + SCHOOLS.spread.cost[i] }))
  const own = collegeDegree(life)?.schoolName ?? life.edu.current?.schoolName ?? STATE_SCHOOLS.find(x => x.state === state)!.name
  out.push({ id: `macc|${own}`, programId: 'macc', name: own, gpa: gradProgram('macc')!.needs.gpa, sat: 0, clubs: 0, mcat: 0, cost: 1 })
  for (const p of GRAD_PROGRAMS) if (p.spread) out.push(...programSchools(life, p, state))
  return out
}
/** Three schools for a program: the one your state is known for, a private one and a famous one. */
function programSchools(life: Life, p: GradProgram, state: string): College[] {
  const rng = new Rng(hash(`${p.id}|${life.seed}`))
  const lists = (NAMES.schools.graduate as Record<string, { state: Record<string, string>; national: string[]; top: string[] }>)[p.id]
  const mine = STATE_SCHOOLS.filter(x => x.state === state).sort((a, b) => Number(b.known.includes(p.id === 'mba' ? 'business' : 'medicine')) - Number(a.known.includes(p.id === 'mba' ? 'business' : 'medicine')) || a.tier - b.tier)[0]?.name
  const own = p.id === 'nursing' ? (NAMES.schools.community as Record<string, string>)[state] : p.id === 'mba' || p.id === 'msn' ? mine : lists.state[state]
  const rest = [...rng.shuffle([...lists.national]), ...rng.shuffle([...lists.top]).slice(0, 1)].filter(n => n !== own)
  // Without a public one at home, a private one fills in at private prices
  const names = lists.top.length ? [own ?? rest[0], rest[own ? 0 : 1], rest[rest.length - 1]] : [...(own ? [own] : []), ...rest].slice(0, 3)
  return names.map((name, i) => ({ id: `${p.id}|${name}`, programId: p.id, name, gpa: Math.round((p.needs.gpa + p.spread!.gpa[i]) * 100) / 100, sat: 0, clubs: 0, mcat: 0, test: p.needs.test ? p.needs.test + p.spread!.test[i] : 0, cost: i === 0 && !own ? p.spread!.cost[1] : p.spread!.cost[i] }))
}
export const findSchool = (life: Life, id: string) => [...colleges(life), ...gradSchools(life)].find(c => c.id === id)

/** What a school asks for and where you stand. */
export function schoolStanding(life: Life, c: College): Standing {
  const { edu } = life
  const close = SCHOOLS.close
  const grad = gradProgram(c.programId)
  if (grad?.after === 'diploma') {
    const needs: Need[] = [must('Diploma or GED', eduRank[edu.level] >= 1 || (life.age >= 17 && !!edu.k12), eduRank[edu.level] >= 1 ? 'Yes' : life.age >= 17 && edu.k12 ? 'one coming this spring' : 'No', 'The GED counts.')]
    if (c.gpa) needs.push(atLeast('GPA', c.gpa, currentGpa(life) || highSchoolGpa(life), close.gpa, gpaText, 'Study Harder raises it. A year at community college replaces your high school grades.'))
    return judge([...needs, ...condNeeds(life, grad.when ?? {})])
  }
  if (grad) {
    const finishing = edu.current?.level === 'bachelor' && edu.current.credits >= 90
    const degree = collegeDegree(life)
    const major = degree?.major ?? edu.current?.major ?? ''
    const needs: Need[] = [must('Bachelor\'s degree', !!degree || finishing, degree ? 'Yes' : finishing ? 'one coming this spring' : 'No', 'Any major works.')]
    if (grad.majors) needs[0] = must(grad.majors.length > 1 ? 'Bachelor\'s in engineering' : 'Bachelor\'s in accounting', (!!degree || finishing) && grad.majors.includes(major), degree || finishing ? majorById(major || 'english').name : 'No', undefined, grad.majors.length > 1 ? 'Aerospace, mechanical, electrical or computer' : 'Yes')
    if (c.programId === 'med') needs.push(must('Pre-med classes', edu.premed, edu.premed ? 'Yes' : 'No', 'Choose medicine under Education, Medical school.'))
    needs.push(atLeast('GPA', c.gpa, degree?.gpa ?? currentGpa(life), close.gpa, gpaText, 'Study Harder raises it every year you are in school.'))
    if (c.mcat) needs.push(edu.mcat === null ? must('MCAT', false, 'no score yet', 'Study for it from junior year on.', whole(c.mcat)) : atLeast('MCAT', c.mcat, edu.mcat, close.mcat, whole, 'You can retake it every year. Each try goes better.'))
    if (c.test) {
      const name = testInfo(grad.test!).name
      const got = edu.tests[grad.test!]
      needs.push(got ? atLeast(name, c.test, got.best, close.test[grad.test!], whole, 'You can retake it every year. Each try goes better.') : must(name, false, 'no score yet', 'Study for it from junior year on.', whole(c.test)))
    }
    return judge([...needs, ...condNeeds(life, grad.when ?? {})])
  }
  const last = life.age >= 17 && !!edu.k12
  const diploma = must('Diploma or GED', eduRank[edu.level] >= 1 || last, eduRank[edu.level] >= 1 ? 'Yes' : last ? 'one coming this spring' : 'No', edu.k12 ? 'You apply in your last year of high school.' : 'The GED counts.')
  if (c.programId === 'community') return judge([diploma])
  const transfer = edu.credits >= 24
  if (transfer) return judge([diploma, atLeast('College GPA', c.gpa, currentGpa(life) || highSchoolGpa(life), close.gpa, gpaText, 'With a year of college done, they skip the SAT.')])
  const needs = [diploma, atLeast('GPA', c.gpa, highSchoolGpa(life), close.gpa, gpaText, edu.k12 ? 'Study Harder raises it every year.' : 'A strong year at community college replaces your high school grades.')]
  needs.push(edu.sat === null ? must('SAT', false, 'no score yet', 'Take it from 15 on. You can retake it every year.', whole(c.sat)) : atLeast('SAT', c.sat, edu.sat, close.sat, whole, 'Retakes, a tutor and studying harder all add points.'))
  if (c.clubs) needs.push(atLeast('Years in clubs or sports', c.clubs, edu.clubYears, 0, whole, 'Join one and stick with it.'))
  return judge(needs)
}

export interface CostQuote { budget: number; grants: number; yearly: number; family: number; you: number; tuition: number; gi: number }
export function costQuote(life: Life, programId: string, name?: string): CostQuote {
  const grad = gradProgram(programId)
  const shift = (name && findSchool(life, `${programId}|${name}`)?.cost) || 1
  const f = family(life)
  const parents = parentsOf(life)
  // Help with school depends on someone being there, and on still speaking
  const warmth = parents.length ? clamp((Math.max(...parents.map(p => p.rel)) - 12) / 22, 0, 1) : 0
  const giLeft = life.memory.flags.gi_bill !== undefined ? (life.memory.flags.gi_years ?? 4) : 0
  const gi = (tuition: number) => (giLeft > 0 ? Math.min(tuition, 30000) + 9000 : 0)
  if (grad) {
    const pays = { poor: 0, working: 0, middle: 0.05, upper: 0.25, rich: 0.75 }[life.wealth] * warmth
    const budget = Math.round(grad.budget * shift)
    const yearly = Math.max(0, budget - gi(grad.tuition))
    return { budget, grants: 0, yearly: Math.round(yearly), family: Math.round(yearly * pays), you: Math.round(yearly * (1 - pays)), tuition: Math.round(grad.tuition * shift), gi: Math.round(gi(grad.tuition)) }
  }
  const type = schoolType(programId)
  const budget = type.budget * shift
  const homeSaves = (life.housing === 'parents' || life.housing === 'own') && (programId === 'community' || programId === 'in_state') ? (type.budget - type.tuition) * 0.5 : 0
  const strength = clamp((highSchoolGpa(life) - 3.2) / 0.8, 0, 1) * 0.6 + clamp(((life.edu.sat ?? 900) - 1150) / 400, 0, 1) * 0.4
  const merit = programId === 'ivy' ? 0 : strength * SCHOOLS.aid.meritMax * budget
  const grants = Math.min((type.budget - type.net) * f.grants * shift + merit, budget * 0.97)
  const service = gi(type.tuition)
  const yearly = Math.max(giLeft > 0 ? 0 : budget * 0.03, budget - grants - homeSaves - service)
  const pays = yearly * f.collegePays * warmth * ('fund_low' in life.memory.flags ? 0.5 : 1)
  return { budget: Math.round(budget), grants: Math.round(grants), yearly: Math.round(yearly), family: Math.round(pays), you: Math.round(yearly - pays), tuition: Math.round(type.tuition * shift), gi: Math.round(service) }
}

/** "law school", "aerospace PhD" */
const programWord = (p: GradProgram) => p.name.toLowerCase().replace(/\bphd\b/, 'PhD')
const seats = (life: Life) => life.edu.offers.filter(o => life.turn - o.turn <= 1)
export const offersOpen = seats
/** One try per school per year. Meeting everything means a yes. */
export function applyTo(life: Life, id: string): string | null {
  const c = findSchool(life, id)
  if (!c) return 'That school is not on your list.'
  const { edu } = life
  if (seats(life).some(o => o.id === id)) return `${c.name} already said yes.`
  if (edu.degrees.some(d => d.schoolType === c.programId && c.programId !== 'community')) return 'You already have that degree.'
  if (edu.tried[id] === life.turn) return `You already applied to ${c.name} this year.`
  const s = schoolStanding(life, c)
  if (s.status === 'no') return missingLine(s)
  const med = c.programId === 'med'
  const grad = gradProgram(c.programId)
  if (med && edu.tried.med !== life.turn) charge(life, SCHOOLS.medSchool.applyCost)
  else if (!med && family(life).covers >= 0.5 && !life.edu.k12) charge(life, Math.min(life.money.cash, FAMILY.teen.applyFee))
  if (med) edu.tried.med = life.turn
  edu.tried[id] = life.turn
  if (s.status === 'close' && !stream(life, `apply-${id}`).chance(s.odds)) {
    say(life, 'bad', `You did not get into ${c.name}. You were just under the line: ${missingLine(s)}. You can apply again next year.`)
    bump(life, 'happiness', med ? -6 : -3)
    return null
  }
  edu.offers = seats(life)
  edu.offers.push({ id, programId: c.programId, schoolName: c.name, turn: life.turn })
  tell(life, 2, 'good', `You got into ${grad && c.programId !== 'macc' && !c.name.toLowerCase().includes('school') && !c.name.includes('Institute') ? `${programWord(grad)} at ` : ''}${c.name}!`)
  bump(life, 'happiness', med ? 9 : grad?.level === 'professional' ? 7 : c.programId === 'ivy' ? 7 : 3)
  return null
}
/** Start at a school that accepted you. Community college takes everyone with a diploma. */
export function startAt(life: Life, id: string): string | null {
  const { edu } = life
  const c = findSchool(life, id)
  const offer: Pick<SchoolOffer, 'programId' | 'schoolName'> | undefined = seats(life).find(o => o.id === id) ?? (c?.programId === 'community' ? { programId: 'community', schoolName: c.name } : undefined)
  if (!offer) return 'You need an acceptance from them first.'
  if (edu.k12) return 'Your seat is waiting. Finish high school first.'
  if (offer.programId === 'community' && eduRank[edu.level] < 1) return 'You need a diploma or GED first.'
  const grad = gradProgram(offer.programId)
  if (grad && grad.after !== 'diploma' && !collegeDegree(life)) return 'Your seat is waiting. Finish your degree first.'
  if (life.career.job?.careerId === 'military' && life.career.job.years < 4) return 'You signed a four-year contract.'
  enroll(life, offer.programId, offer.schoolName)
  return null
}
/** What the school costs now, after whatever the team pays. */
export function reprice(life: Life) {
  const now = life.edu.current
  if (!now) return
  const q = costQuote(life, now.programId, now.schoolName)
  const left = 1 - (life.sport.team?.share ?? 0)
  now.yearlyCost = Math.round(q.yearly * left)
  now.familyShare = Math.round(q.family * left)
}
export function enroll(life: Life, programId: string, schoolName: string, major: string | null = null, aid = { share: 0, words: '' }) {
  const { edu } = life
  const grad = gradProgram(programId)
  const type = grad ? null : schoolType(programId)
  const before = edu.current
  const carriedMajor = major ?? before?.major ?? edu.degrees.find(d => d.major)?.major ?? null
  const cost = costQuote(life, programId, schoolName)
  const left = 1 - aid.share
  const level = (grad ? grad.level : programId === 'community' ? 'associate' : 'bachelor') as Enrollment['level']
  const carried = level === 'bachelor' ? Math.min(edu.credits, 90) : 0
  edu.current = {
    programId, level, schoolName, major: grad?.major ?? carriedMajor, year: 1 + Math.floor(carried / 30), credits: carried,
    needed: level === 'associate' ? 60 : level === 'bachelor' ? 120 : grad!.years * 30, gpaSum: 0, gpaYears: 0, probation: 0, yearlyCost: Math.round(cost.yearly * left), familyShare: Math.round(cost.family * left), tuition: Math.round(cost.tuition * left),
  }
  edu.offers = []
  edu.club = null
  if (type) {
    // The price already covers a room, so a four-year college means a dorm
    if (life.housing !== 'own' && programId !== 'community') life.housing = 'campus'
    edu.network = clamp(edu.network + type.tuning.network, 0, 100)
    if (level === 'bachelor') edu.internTarget = defaultIntern(edu.current.major)
  }
  if (life.edu.path === programId) life.edu.path = null
  // Loans and aid cover a bed while you study, which is one real way off a couch or out of a shelter
  if (['barracks', 'couch', 'homeless'].includes(life.housing)) life.housing = 'roommates'
  for (const loan of life.money.loans) if (['federal', 'grad', 'private'].includes(loan.kind)) loan.status = 'school'
  say(life, 'school', `You started at ${schoolName}${grad ? `: ${programWord(grad)}` : ''}. ${aid.words ? `You are there on a ${aid.words}. ` : ''}${cost.you * left > 100 ? `About ${money(cost.you * left)} a year is on you` : 'It costs you almost nothing'}${cost.gi ? ' after the GI Bill' : cost.grants > 0 && left > 0 ? ' after aid' : ''}${cost.family * left > 500 ? `, and your family pays ${money(cost.family * left)}` : ''}.`)
  if (type) {
    // Two years at a community college and then somewhere new is a fresh start
    newScene(life)
    meetRoommate(life)
  }
  if (!grad && !carriedMajor) majorCard(life)
}
export function majorCard(life: Life) {
  life.pending.push({
    id: uid(life, 'p'), kind: 'major', title: 'Choose a major', text: 'You can change it later. Switching after sophomore year costs you some credits.',
    options: MAJORS.map(m => ({ id: m.id, label: m.name, detail: `${money(m.early)} early on, ${money(m.mid)} mid-career. ${m.hard >= 0.26 ? 'Very hard classes' : m.hard >= 0.18 ? 'Hard classes' : m.hard >= 0.1 ? 'Normal classes' : 'Easier classes'}${knownFor(life.edu.current?.schoolName ?? '', m.id) ? '. Your school is known for this' : ''}` })),
  })
}
export function pickMajor(life: Life, id: string) {
  if (!life.edu.current) return
  life.edu.current.major = id
  life.edu.internTarget = defaultIntern(id)
  say(life, 'choice', `You declared a major: ${majorById(id).name.toLowerCase()}.`)
}
export function defaultIntern(major: string | null): string {
  if (major === 'accounting') return 'accounting'
  if (major === 'finance' || major === 'economics') return 'finance'
  if (major === 'education') return 'teaching'
  if (major === 'aerospace_engineering') return 'aerospace'
  return 'field'
}

/** One year of college or grad school: grades, clubs, internship, cost, borrowing and graduation. */
export function schoolYear(life: Life): { earned: number; borrowed: number; paid: number } {
  const now = life.edu.current
  if (!now) return { earned: 0, borrowed: 0, paid: 0 }
  const cfg = balance(life).school
  const rng = stream(life, 'school')
  const { edu } = life
  const grad = gradProgram(now.programId)
  const gpa = clamp(Math.round((gradeTarget(life) + rng.normal(0, cfg.noise * (edu.study === 'hard' ? 0.35 : 1))) * 100) / 100, 0.3, 4)
  now.gpaSum += gpa
  now.gpaYears++
  const total = now.gpaSum / now.gpaYears
  const earnedCredits = grad ? 30 : gpa < cfg.failGpa ? 12 : gpa < 2 ? 24 : 30
  now.credits += earnedCredits
  if (!grad || now.programId === 'macc' || grad.credits) edu.credits += earnedCredits
  effortYear(life)
  edu.network = clamp(edu.network + 2 + (edu.study === 'hard' ? 1.5 : 0) + (knownFor(now.schoolName, now.major) ? SCHOOL_EDGE.network : 0), 0, 100)
  if (eduRank[edu.level] < 2 && now.level !== 'certificate') edu.level = 'some'

  // Paying for it: student work, then savings above a small cushion, then loans
  const wages = partPay(life) * (now.level === 'professional' ? 0.6 : 1) + (grad?.stipend ?? 0)
  let owed = Math.max(0, now.yearlyCost - now.familyShare - wages * 0.9)
  let borrowed = 0
  if (owed > 0) {
    const fromCash = Math.min(owed, Math.max(0, life.money.cash - 1500))
    life.money.cash -= fromCash
    owed -= fromCash
    const limits = LOANS.student
    const prior = (kinds: string[]) => sum(life.money.loans.filter(l => kinds.includes(l.kind)).map(l => l.original))
    const pro = grad?.loan === 'professional'
    const under = !grad || grad.loan === 'federal'
    const cap = grad?.loan === 'private' ? 0 : !under ? Math.min(pro ? limits.professionalYearly : limits.gradYearly, (pro ? limits.professionalTotal : limits.gradTotal) - prior(['grad'])) : Math.min(limits.undergradYearly[Math.min(now.year, 5) - 1], limits.undergradTotal - prior(['federal']))
    const take = Math.min(owed, Math.max(0, cap))
    addStudentLoan(life, under ? 'federal' : 'grad', take)
    addStudentLoan(life, 'private', owed - take)
    borrowed = owed
  } else life.money.cash += Math.max(0, wages * 0.9 - (now.yearlyCost - now.familyShare)) * 0.6
  if (life.memory.flags.gi_bill !== undefined) {
    const left = (life.memory.flags.gi_years ?? 4) - 1
    life.memory.flags.gi_years = left
    if (left <= 0) {
      delete life.memory.flags.gi_bill
      reprice(life)
    }
  }

  if (now.level === 'bachelor' && now.credits >= 60) intern(life, total)

  const label = grad ? `${ordinal(now.year)} year of ${programWord(grad)}` : ['Freshman', 'Sophomore', 'Junior', 'Senior'][now.year - 1] ? `${['Freshman', 'Sophomore', 'Junior', 'Senior'][now.year - 1]} year` : `Year ${now.year}`
  say(life, 'school', `You finished ${label[0].toLowerCase()}${label.slice(1)} with a ${gpa.toFixed(2)} GPA${now.gpaYears > 1 ? `, ${total.toFixed(2)} overall` : ''}.${borrowed > 50 ? ` You borrowed ${money(borrowed)}.` : ''}`)

  if (gpa < cfg.failGpa) {
    now.probation++
    if (now.probation >= cfg.probationYears) {
      tell(life, 2, 'bad', `${now.schoolName} dismissed you for low grades. The credits stay on your record${life.money.loans.length ? ' and so do the loans' : ''}.`)
      news(life, 'dismissed', { school: now.schoolName })
      life.tally.regrets.push({ text: `Failed out of ${now.schoolName}`, size: 40 })
      bump(life, 'happiness', -14)
      finishSchool(life)
      return { earned: wages, borrowed, paid: now.yearlyCost }
    }
    say(life, 'bad', 'You are on academic probation. Another year like this and you are out.')
  }
  if (now.programId === 'med') {
    if (now.year === 3) boardsAndRank(life, total)
    if (now.year >= 4) {
      now.year++
      graduate(life, total)
      matchDay(life)
      return { earned: wages, borrowed, paid: now.yearlyCost }
    }
  }
  now.year++
  if (now.credits >= now.needed) {
    if (staying(life)) {
      life.sport.stay = false
      say(life, 'choice', 'You had the credits to graduate and came back for one more season.')
    } else graduate(life, total)
  }
  return { earned: wages, borrowed, paid: now.yearlyCost }
}

/** What the internship you are chasing asks for. */
export function internStanding(life: Life, target = life.edu.internTarget, gpa = currentGpa(life)): Standing {
  const { edu } = life
  const elite = edu.current ? schoolType(edu.current.programId)?.tuning.elite ?? 0 : 0
  const flight = target === 'coop' || target === 'aerospace'
  const needs: Need[] = flight
    ? [atLeast('GPA', target === 'coop' ? AERO.intern.coopGpa : AERO.intern.gpa, gpa, 0.12, gpaText, 'Study Harder.'), atLeast('Network', AERO.intern.network, edu.network, 8, whole, 'A rocket team, Design/Build/Fly or a lab gets you there.')]
    : target === 'banking'
    ? [atLeast('GPA', 3.5, gpa, 0.1, gpaText, 'Study Harder.'), atLeast('Network', Math.round(62 - elite * 24), edu.network, 8, whole, 'A career club adds the most. Better-known schools need less.')]
    : [atLeast('GPA', target === 'teaching' ? 2.5 : 2.8, gpa, 0.3, gpaText), atLeast('Network', target === 'teaching' ? 0 : 18, edu.network, 12, whole, 'A career club or debate gets you there fast.')]
  return judge(needs)
}
function intern(life: Life, gpa: number) {
  const { edu } = life
  const rng = stream(life, 'intern')
  const target = edu.internTarget
  if (edu.internships.includes(target)) {
    edu.network = clamp(edu.network + 4, 0, 100)
    return
  }
  const s = internStanding(life, target, gpa)
  if (s.status !== 'no' && rng.chance(s.odds)) {
    edu.internships.push(target)
    edu.network = clamp(edu.network + 9, 0, 100)
    if (target === 'aerospace' || target === 'coop') return flightIntern(life, target, rng)
    const pool = target === 'banking' ? 'big_bank' : target === 'accounting' ? 'big_accounting' : target === 'teaching' ? null : 'big_corporate'
    const pay = target === 'banking' ? 19000 : target === 'teaching' ? 1500 : 9000
    life.money.cash += pay * 0.6
    tell(life, 2, 'good', pool ? `You landed a summer internship at ${employerName(pool, life.city, rng)} and kept ${money(pay * 0.6)} of the pay.` : `You student-taught for a semester at ${NAMES.employers.school_district[0].replace('{city}', cityById(life.city).name)}.`)
  } else say(life, 'info', `No ${target === 'coop' ? 'co-op this year' : `${target === 'banking' ? 'banking ' : target === 'aerospace' ? 'aerospace ' : ''}internship this summer`}. ${missingLine(s)}.`)
}
/** A summer, or a co-op: two semesters of real work in the middle of school, for real pay, and one more year until you graduate. */
function flightIntern(life: Life, target: 'aerospace' | 'coop', rng: Rng) {
  const { edu } = life
  const spot = aeroSpot(life, careerById('aerospace'), 0, rng, rng.pick(['defense', 'commercial', 'space', 'gov']))
  // Engineering employers of every kind count it
  for (const id of ['aerospace', 'field']) if (!edu.internships.includes(id)) edu.internships.push(id)
  if (target === 'aerospace') {
    life.money.cash += AERO.intern.pay * 0.6
    return tell(life, 2, 'good', `You landed a summer internship at ${spot.employer} in ${cityById(spot.city).name} and kept ${money(AERO.intern.pay * 0.6)} of the pay.`)
  }
  life.memory.flags.aero_hands = (life.memory.flags.aero_hands ?? 0) + 1
  life.career.exp.aerospace = (life.career.exp.aerospace ?? 0) + 1
  life.money.cash += AERO.intern.coopPay * 0.7
  if (edu.current) edu.current.credits = Math.max(60, edu.current.credits - 30)
  tell(life, 2, 'good', `You did a co-op at ${spot.employer} in ${cityById(spot.city).name}: a year of real work for ${money(AERO.intern.coopPay)}. You graduate a year later, and it counts as a year of experience.`)
}

function graduate(life: Life, gpa: number) {
  const now = life.edu.current!
  const grad = gradProgram(now.programId)
  life.edu.degrees.push({ level: now.level, schoolName: now.schoolName, schoolType: now.programId, major: now.major, gpa: Math.round(gpa * 100) / 100, age: life.age })
  if (now.level !== 'certificate' && eduRank[now.level] > eduRank[life.edu.level]) life.edu.level = now.level
  const what = grad ? grad.words : now.level === 'associate' ? 'an associate degree' : `a degree in ${inline(majorById(now.major ?? 'english').name)}`
  tell(life, 1, 'good', `You graduated from ${now.schoolName} with ${what} and a ${gpa.toFixed(2)} GPA.`)
  big(life, { kind: 'graduation', head: now.schoolName, sub: grad ? grad.name : now.level === 'associate' ? 'Associate degree' : `${majorById(now.major ?? 'english').name}, ${gpa.toFixed(2)} GPA` })
  win(life, `Earned ${what} from ${now.schoolName}`, grad ? 60 : 35)
  bump(life, 'happiness', 8)
  bump(life, 'reputation', now.level === 'associate' ? 2 : 4)
  const program = now.programId
  if (now.level === 'bachelor') goodbyeCampus(life)
  finishSchool(life)
  if (life.dead) return
  examsAfter(life, program, now.major)
  if (program !== 'med') graduationCard(life)
}

export function finishSchool(life: Life) {
  life.edu.current = null
  life.edu.mate = null
  life.edu.crowd = null
  life.edu.pop = 0
  life.edu.prof = 0
  life.edu.club = null
  life.edu.tutor = false
  if (life.housing === 'campus') landOn(life, parentsOf(life).length && life.age < 24 ? 'parents' : 'roommates')
  if (!seats(life).some(o => gradProgram(o.programId))) startRepayment(life)
}
export const ordinal = (n: number) => ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][n - 1] ?? `Year ${n}`

/** Every school of these kinds on your list, whatever your age, with where you stand. */
export const schoolsFor = (life: Life, programs: string[]) =>
  [...colleges(life), ...gradSchools(life)].filter(c => programs.includes(c.programId)).map(school => ({ school, standing: schoolStanding(life, school), grad: !!gradProgram(school.programId) }))
/** Why you can't apply there now, apart from what the school asks for. */
export function schoolBlock(life: Life, c: College): string | null {
  const { edu } = life
  const now = edu.current
  if (now && now.programId === c.programId && now.schoolName === c.name) return 'You go here now'
  if (gradProgram(c.programId)) {
    if (edu.degrees.some(d => d.schoolType === c.programId)) return 'You already have this degree'
    if (c.programId === 'nursing' && life.career.licenses.includes('nurse')) return 'You are already a nurse'
    if (gradProgram(c.programId)!.after === 'diploma') return now ? 'Finish what you started first' : edu.k12 && life.age < 17 ? 'Applications open senior year' : null
    return now && now.level !== 'bachelor' ? 'Finish what you started first' : edu.k12 ? 'College comes first' : null
  }
  if (eduRank[edu.level] >= 4) return 'You already have a degree'
  if (c.programId === 'community' && (eduRank[edu.level] >= 3 || now)) return now ? 'You are already in school' : 'You already have this degree'
  if (now?.level === 'bachelor' && (now.year < 2 || now.credits >= 90)) return now.credits >= 90 ? 'You are almost done here' : 'You can transfer after your first year'
  if (life.age < 17) return 'Applications open senior year'
  return null
}

/** Schools worth showing right now, with where you stand at each. */
export function schoolChoices(life: Life): { school: College; standing: Standing; grad: boolean }[] {
  const { edu } = life
  const out: { school: College; standing: Standing; grad: boolean }[] = []
  const add = (c: College, grad: boolean) => out.push({ school: c, standing: schoolStanding(life, c), grad })
  if (life.age >= 16 && eduRank[edu.level] < 4 && edu.current?.level !== 'bachelor') for (const c of colleges(life)) if (!(c.programId === 'community' && (eduRank[edu.level] >= 3 || edu.current))) add(c, false)
  if (edu.current?.level === 'bachelor' && edu.current.year >= 2 && edu.current.credits < 90) for (const c of colleges(life)) if (c.programId !== 'community' && c.name !== edu.current.schoolName) add(c, false)
  for (const c of gradSchools(life)) {
    const g = GRAD_PROGRAMS.find(p => p.id === c.programId)!
    if (g.after === 'diploma' ? (edu.k12 && life.age < 17) || !!edu.current : !collegeDegree(life) && edu.current?.level !== 'bachelor') continue
    if (edu.degrees.some(d => d.schoolType === c.programId) || edu.current?.programId === c.programId) continue
    if (!schoolFits(life, c.programId)) continue
    if (g.majors && !g.majors.includes(collegeDegree(life)?.major ?? edu.current?.major ?? '')) continue
    add(c, true)
  }
  return out
}
export const yearsLeft = (life: Life, programId: string) => gradProgram(programId)?.years ?? (programId === 'community' ? 2 : Math.max(1, Math.ceil((120 - Math.min(life.edu.credits, 90)) / 30)))
export { programName }
export function afterSchoolRefresh(life: Life) { refreshOpenings(life) }
