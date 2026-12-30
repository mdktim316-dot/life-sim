import { kinIn } from './firms'
import { AERO, HEIRS, careerById, carModel, gradProgram, homeType, majorById } from './data'
import { commute, where } from './systems/rentals'
import type { Cond, Life, Range, StatKey } from './types'
import { inline, invested, netWorth } from './util'
import { athletic, starsOf } from './systems/sport'
import { fits } from './systems/happen'
import { employerOf, gateSoon, ruleRow } from './careers/aero'

const inRange = (n: number, range?: Range) => !range || (n >= range[0] && (range[1] === null || n <= range[1]))
const has = (list: string[] | undefined, value: string) => !list || list.includes(value)

const WHO: Record<string, string[]> = { parent: ['mother', 'father'], friend: ['friend'], sibling: ['sibling'], partner: ['partner', 'fiance', 'spouse'] }
export const latestDegree = (life: Life) => life.edu.degrees[life.edu.degrees.length - 1] ?? null
/** Your highest finished degree and where it is from: "Law degree, Harvard". Null when no degree matches your level. */
export const degreeName = (life: Life): string | null => {
  const d = [...life.edu.degrees].reverse().find(x => x.level === life.edu.level)
  if (!d) return null
  const what = gradProgram(d.schoolType)?.degree ?? (d.level === 'associate' ? 'Associate degree' : d.level === 'bachelor' ? `Bachelor's ${d.major ? `in ${inline(majorById(d.major).name)}` : 'degree'}` : null)
  return what && `${what}, ${d.schoolName}`
}
export const collegeDegree = (life: Life) => life.edu.degrees.find(d => d.level === 'bachelor') ?? null
export const currentGpa = (life: Life) => {
  const now = life.edu.current
  if (now && now.gpaYears > 0) return now.gpaSum / now.gpaYears
  if (latestDegree(life)) return latestDegree(life)!.gpa
  const k = life.edu.k12
  return k ? (k.gpaYears ? k.gpaSum / k.gpaYears : (k.last ?? 0)) : (life.edu.hsGpa ?? 0)
}
/** Which year of a two or four-year college you are in. 0 anywhere else. */
export const campusYear = (life: Life) => (life.edu.current && ['associate', 'bachelor'].includes(life.edu.current.level) ? life.edu.current.year : 0)
const FINANCE = ['accounting', 'banking', 'finance']
/** Years on Work Harder in a line of work. The money fields count for each other. */
export const hardYears = (life: Life, group: string) => (FINANCE.includes(group) ? FINANCE : [group]).reduce((n, g) => n + (life.career.hard[g] ?? 0), 0)
export const isResident = (life: Life) => life.career.job?.careerId === 'medicine' && life.career.job.level === 0
export const isAttending = (life: Life) => life.career.job?.careerId === 'medicine' && life.career.job.level > 0

/** How many years you have kept something up, from habits.json. 0 when you have not. */
export const habitYears = (life: Life, id: string) => { const from = life.memory.flags[`h_${id}`]; return from === undefined ? 0 : life.turn - from }

/** Engineering jobs at an aerospace employer. Astronauts and founders have their own rules. */
export const isAero = (careerId: string) => careerId === 'aerospace' || careerId === 'aerospace_mgmt'
function aeroMeets(life: Life, c: NonNullable<Cond['aero']>): boolean {
  const { job, aero } = life.career
  if (c.judge && !inRange(aero?.judge ?? 0, c.judge)) return false
  if (c.clear && !c.clear.includes(aero?.clear.state ?? 'none')) return false
  const { judge: _, clear: __, ...rest } = c
  if (!Object.keys(rest).length) return true
  if (!job || !aero || !job.pool.startsWith('aero_') || !(isAero(job.careerId) || job.careerId === 'astronaut')) return false
  const kind = job.pool.slice(5) as keyof typeof AERO.kinds
  if (c.kind && !c.kind.includes(kind)) return false
  if (c.path && c.path !== (job.careerId === 'aerospace' ? 'tech' : job.careerId === 'astronaut' ? 'space' : 'lead')) return false
  if (c.step && !(job.careerId === 'aerospace' && inRange(ruleRow(employerOf(job.employer), job.careerId, job.level), c.step))) return false
  if (c.stock && !inRange(aero.stock.find(s => s.employer === job.employer)?.value ?? 0, c.stock)) return false
  if (c.stage || c.gate !== undefined || c.build || c.health) {
    const p = aero.program
    if (!p || (c.stage && !c.stage.includes(AERO.stages[p.stage].id)) || (c.build && !c.build.includes(p.build)) || !inRange(p.health, c.health)) return false
    if (c.gate !== undefined && c.gate !== gateSoon(life)) return false
  }
  return true
}

export const collegeSeasons = (life: Life) => life.sport.seasons.filter(s => s.at === 'college').length
/** One small language for "who qualifies", shared by job requirements and events. */
export function meets(life: Life, c: Cond): boolean {
  const { edu, career, money } = life
  const job = career.job
  const def = job ? careerById(job.careerId) : null
  if (!inRange(life.age, c.age)) return false
  if (c.edu && !c.edu.includes(edu.level)) return false
  if (c.aero && !aeroMeets(life, c.aero)) return false
  if (c.hands && !inRange(life.memory.flags.aero_hands ?? 0, c.hands)) return false
  if (c.major) {
    const major = edu.current?.major ?? collegeDegree(life)?.major ?? latestDegree(life)?.major ?? ''
    if (!major || !c.major.includes(major)) return false
  }
  if (c.degree && !edu.degrees.some(d => c.degree!.includes(d.schoolType))) return false
  if (c.clean !== undefined && c.clean === 'record' in life.memory.flags) return false
  if (c.gpa && !inRange(currentGpa(life), c.gpa)) return false
  if (!inRange(edu.network, c.network)) return false
  if (c.internship && !c.internship.some(i => edu.internships.includes(i))) return false
  if (c.exp && !Object.entries(c.exp).every(([group, years]) => (career.exp[group] ?? 0) >= years)) return false
  for (const [group, n] of Object.entries(c.hard ?? {})) if (hardYears(life, group) < n) return false
  if (c.expYears !== undefined && career.expYears < c.expYears) return false
  if (!has(c.city, life.city)) return false
  if (c.expYearsMax !== undefined && career.expYears > c.expYearsMax) return false
  if (c.license && !c.license.every(l => career.licenses.includes(l))) return false
  if (c.notLicense && c.notLicense.some(l => career.licenses.includes(l))) return false
  if (!inRange(money.cash, c.cash)) return false
  if (!inRange(career.perf, c.perf)) return false
  if (c.employed !== undefined && c.employed !== !!job) return false
  if (c.retired !== undefined && c.retired !== career.retired) return false
  if (c.group && !(def && c.group.includes(def.group))) return false
  if (c.career && !(job && c.career.includes(job.careerId))) return false
  if (c.level && !(job && inRange(job.level, c.level))) return false
  if (c.places && !(job?.firm && inRange(job.firm.places, c.places))) return false
  if (c.kin !== undefined && c.kin !== (!!job?.firm && kinIn(life).length > 0)) return false
  if (c.jobYears && !(job && inRange(job.years, c.jobYears))) return false
  // Out of work for a while, not someone who picked up a diploma this spring
  if (c.idle !== undefined && c.idle !== (!job && !career.retired && !edu.current && !edu.k12 && !edu.degrees.some(d => d.age === life.age))) return false
  if (c.inSchool !== undefined && c.inSchool !== !!(edu.current || edu.k12)) return false
  if (c.program && !(edu.current && c.program.includes(edu.current.programId))) return false
  if (c.resident !== undefined && c.resident !== isResident(life)) return false
  if (c.attending !== undefined && c.attending !== isAttending(life)) return false
  if (!has(c.housing, life.housing) || !has(c.lifestyle, life.lifestyle) || !has(c.freeTime, life.freeTime)) return false
  if (!has(c.wealth, life.wealth) || !has(c.effort, career.effort) || !has(c.economy, life.world.phase)) return false
  if (c.trend && !(life.world.trend && c.trend.includes(life.world.trend.id))) return false
  if (c.flag && !c.flag.every(f => f in life.memory.flags)) return false
  if (c.notFlag && c.notFlag.some(f => f in life.memory.flags)) return false
  if (c.netWorth && !inRange(netWorth(life), c.netWorth)) return false
  if (c.income && !inRange(money.sheet ? money.sheet.salary + money.sheet.bonus : (job?.pay ?? 0), c.income)) return false
  if (c.invested && !inRange(invested(life), c.invested)) return false
  if (c.k401 && !inRange(money.k401, c.k401)) return false
  if (c.debt && !Object.entries(c.debt).every(([kind, min]) => ((kind === 'card' || kind === 'unsecured' ? money.card : 0) + money.loans.filter(l => (kind === 'student' ? ['federal', 'grad', 'private'] : kind === 'unsecured' ? ['personal', 'medical', 'practice'] : [kind]).includes(l.kind)).reduce((a, l) => a + l.balance, 0)) >= min)) return false
  const car = life.garage[0]
  if (c.car !== undefined && c.car !== !!car) return false
  if (c.carLevel && !(car && inRange(Math.max(...life.garage.map(g => carModel(g.modelId).level)), c.carLevel))) return false
  if (c.carCondition && !(car && inRange(car.condition, c.carCondition))) return false
  if (c.coverage && !(car && c.coverage.includes(car.coverage))) return false
  if (c.hasFriend !== undefined && c.hasFriend !== life.people.some(p => p.role === 'friend' && p.alive)) return false
  if (c.hasParent !== undefined && c.hasParent !== life.people.some(p => (p.role === 'mother' || p.role === 'father') && p.alive)) return false
  if (c.person) for (const [who, spot] of Object.entries(c.person)) if (!life.people.some(p => p.alive && WHO[who].includes(p.role) && fits(p, spot))) return false
  if (c.partner || c.partnerRel || c.together !== undefined) {
    const mate = life.people.find(p => p.alive && ['partner', 'fiance', 'spouse'].includes(p.role))
    if (c.partner && !c.partner.includes(mate?.role ?? 'none')) return false
    if (c.partnerRel && !(mate && inRange(mate.rel, c.partnerRel))) return false
    if (c.together !== undefined && c.together !== (!!mate && life.love.together)) return false
  }
  if (c.kids && !inRange(life.people.filter(p => p.alive && p.role === 'child').length, c.kids)) return false
  if (c.kidAge && !life.people.some(p => p.alive && p.role === 'child' && inRange(p.age, c.kidAge))) return false
  if (c.hasEx !== undefined && c.hasEx !== life.people.some(p => p.alive && p.role === 'ex')) return false
  if (!inRange(life.credit, c.credit)) return false
  if (c.insured !== undefined && c.insured !== hasHealthCover(life)) return false
  if (c.legacy) {
    const from = life.setup.from
    if (!from) return false
    const me = from.me
    const bond = me.kid?.childhoodBond ?? me.rel
    if (c.legacy === 'close' && bond < HEIRS.close) return false
    if (c.legacy === 'distant' && bond > HEIRS.distant) return false
    if (c.legacy === 'spoiled' && !(me.kid?.raise === 'easy' && me.kid.stats.discipline < HEIRS.spoiled)) return false
    if (c.legacy === 'home' && !from.home) return false
  }
  if (c.hasSibling !== undefined && c.hasSibling !== life.people.some(p => p.role === 'sibling' && p.alive)) return false
  if (c.parents && !inRange(life.people.filter(p => (p.role === 'mother' || p.role === 'father') && p.alive).length, c.parents)) return false
  if (c.parentAge && !life.people.some(p => (p.role === 'mother' || p.role === 'father') && p.alive && inRange(p.age, c.parentAge))) return false
  if (c.grandkids !== undefined && c.grandkids !== life.people.some(p => p.alive && p.role === 'child' && (p.little?.length ?? 0) > 0)) return false
  if (c.stage && !(edu.k12 && c.stage.includes(edu.k12.stage))) return false
  if (c.club && !(edu.club && c.club.includes(edu.club))) return false
  if (c.pop && !(edu.pop > 0 && inRange(edu.pop, c.pop))) return false
  if (c.prof && !(campusYear(life) && inRange(edu.prof, c.prof))) return false
  if (c.crowd && !c.crowd.includes(edu.crowd ?? '')) return false
  if (c.campus && !(campusYear(life) && inRange(campusYear(life), c.campus))) return false
  if (c.team || c.teamAt || c.role || c.teamWork || c.tier || c.scholar !== undefined) {
    const t = life.sport.team
    if (!t || (c.team && !c.team.includes(t.sport)) || (c.teamAt && !c.teamAt.includes(t.at)) || (c.role && !c.role.includes(t.role)) || (c.teamWork && !c.teamWork.includes(life.sport.work)) || (c.tier && !(t.at === 'college' && inRange(t.tier, c.tier))) || (c.scholar !== undefined && c.scholar !== t.share > 0)) return false
  }
  if (c.stars && !(life.sport.team && inRange(starsOf(life.sport.rating), c.stars))) return false
  if (c.athletic && !inRange(athletic(life), c.athletic)) return false
  const pro = life.sport.pro
  if (c.pro && !inRange(pro?.seasons ?? 0, c.pro)) return false
  if (c.ball && !inRange(collegeSeasons(life), c.ball)) return false
  if (c.fans && !inRange(pro?.fans ?? 0, c.fans)) return false
  if (c.play) {
    const p = c.play
    if (!pro || (p.at ? !p.at.includes(pro.at) : p.after ? pro.at !== 'done' : pro.at === 'done')) return false
    if ((p.league && !p.league.includes(pro.league)) || (p.role && !(pro.at === 'team' && p.role.includes(pro.role))) || (p.pos && !p.pos.includes(pro.pos)) || (p.who && !p.who.includes(life.money.who))) return false
    if (!inRange(pro.seasons, p.season) || !inRange(pro.wear, p.wear) || !inRange(life.money.habit, p.habit) || !inRange(life.money.kin, p.kin) || !inRange(pro.earned, p.earned)) return false
    if (p.left && !(pro.deal && inRange(pro.deal.pays.length - pro.deal.n, p.left))) return false
    if (p.after && !inRange(life.age - (pro.left ?? life.age), p.after)) return false
  }
  if (c.roomie) {
    const mate = edu.current && edu.mate ? life.people.find(p => p.alive && p.id === edu.mate) : null
    if (!mate || !inRange(mate.rel, c.roomie)) return false
  }
  if (c.study && !((edu.current || edu.k12) && c.study.includes(edu.study))) return false
  if (c.hours && !c.hours.includes(edu.hours)) return false
  if (!inRange(life.tally.trouble, c.trouble)) return false
  if (c.ownsHome !== undefined && c.ownsHome !== life.homes.length > 0) return false
  if (c.livesInHome !== undefined && c.livesInHome !== (life.housing === 'own')) return false
  if (c.landlord !== undefined && c.landlord !== life.homes.some(h => h.use === 'rent')) return false
  if (c.yard && !(life.homes.length && homeType((life.homes.find(h => h.use === 'live') ?? life.homes[0]).typeId).drive > 0)) return false
  if (c.homeCondition && !(life.homes[0] && inRange(life.homes[0].condition, c.homeCondition))) return false
  if (c.safety || c.placeCondition || c.landlordCare) {
    const w = where(life)
    if (!inRange(w.safety, c.safety) || !inRange(w.condition, c.placeCondition) || !inRange(w.landlord, c.landlordCare)) return false
  }
  if (c.commute && !inRange(commute(life), c.commute)) return false
  if (c.mates && !inRange(life.place?.mates ?? 0, c.mates)) return false
  if (c.carCare && !(car && c.carCare.includes(car.care))) return false
  if (c.homeCare && !life.homes.some(h => h.use === 'live' && c.homeCare!.includes(h.care))) return false
  if (c.habit && !Object.entries(c.habit).every(([id, r]) => habitYears(life, id) > 0 && inRange(habitYears(life, id), r))) return false
  // Something you have never done counts from when you turned 18
  if (c.last && !Object.entries(c.last).every(([f, r]) => inRange(life.turn - (life.memory.flags[f] ?? Math.min(life.turn, life.turn - life.age + 18)), r))) return false
  if (c.track && !(career.track && !career.training && c.track.includes(career.track) && job)) return false
  if (c.trackYears && !Object.entries(c.trackYears).every(([id, n]) => (career.trackYears[id] ?? 0) >= n)) return false
  if (c.stats) for (const [key, range] of Object.entries(c.stats)) if (!inRange(life.stats[key as StatKey], range as Range)) return false
  return true
}

/** Covered by a job, a parent's plan (under 26), Medicare, a school plan, or a plan you buy yourself. */
export function hasHealthCover(life: Life): boolean {
  // One of you having it covers the house
  if (life.people.some(p => p.alive && p.role === 'spouse' && p.work)) return true
  const job = life.career.job
  if (life.age >= 65 || life.age < 26 || life.edu.current) return true
  if (job && !careerById(job.careerId).selfEmployed) return true
  return life.money.insured
}
