// Turns a condition from the data files into a checklist: what is needed, what you have, and how close you are.
import { GROUPS, HAPPEN, LICENSES, PROMOTION, INTERVIEWS, careerById, cityById, clubById, gradProgram, majorById, trackById, type CareerDef } from './data'
import type { Cond, Life, Person, StatKey } from './types'
import { clamp, inline, money } from './util'
import { coachStanding, coachStep, coachTitle, isCoach } from './careers/coach'
import { collegeDegree, degreeName, collegeSeasons, isAero, currentGpa, hardYears, latestDegree } from './cond'
import { parentIn } from './systems/folks'
import { exitsInto } from './systems/tracks'
import { jobTitle } from './systems/career'
import { athletic } from './systems/sport'
import { JUDGE_TIP, promoNeeds, employerOf, ruleRow, stepAfter, stepAt } from './careers/aero'
import { atLeast, gpaText, judge, must, whole, type Need, type Standing } from './req'

const EDU: Record<string, string> = { none: 'No diploma', ged: 'GED', hs: 'High school', some: 'Some college', associate: 'Associate degree', bachelor: 'Bachelor\'s degree', master: 'Master\'s degree', professional: 'Doctorate or professional degree' }
const INTERN: Record<string, string> = { banking: 'Banking internship', accounting: 'Accounting internship', finance: 'Finance internship', teaching: 'Student teaching', field: 'Internship', aerospace: 'Aerospace internship' }
const STAT: Record<StatKey, string> = { health: 'Health', happiness: 'Happiness', smarts: 'Smarts', looks: 'Looks', discipline: 'Discipline', reputation: 'Reputation', stress: 'Stress' }
const years = (n: number) => `${n} year${n === 1 ? '' : 's'}`
const HOW: Record<string, string> = {
  cpa: 'Four exam sections plus a year of accounting work.', attorney: 'Law school, then the bar exam.', nurse: 'Nursing school or a nursing major, then the exam.', nurse_practitioner: 'Two more years of school after a year as a nurse.',
  dentist: 'Dental school, then the boards.', pharmacist: 'Pharmacy school, then the exam.', veterinarian: 'Vet school, then the boards.', commercial_pilot: 'A year of flight school.', pe: 'You sit for it by yourself after three years as an engineer.',
  cfe: 'Two years in forensic accounting, then the exam.', cisa: 'Three years in IT audit, then the exam.',
}
const STUDENT_TIP = 'Study Harder in school raises it.'

export function condNeeds(life: Life, c: Cond): Need[] {
  const { edu, career } = life
  const out: Need[] = []
  if (c.age) out.push(life.age < c.age[0] ? must('Age', false, String(life.age), undefined, `${c.age[0]} or older`) : c.age[1] !== null && life.age > c.age[1] ? must('Age', false, String(life.age), undefined, `${c.age[1]} or younger`) : must('Age', true, String(life.age), undefined, c.age[1] === null ? `${c.age[0]} or older` : `${c.age[0]} to ${c.age[1]}`))
  if (c.edu) {
    const degree = c.edu.includes('ged') ? 'Diploma or GED' : c.edu.includes('associate') ? 'Two-year degree or higher' : 'Four-year degree'
    out.push(must('Education', c.edu.includes(edu.level), edu.k12 ? 'Still in high school' : degreeName(life) ?? EDU[edu.level], degree === 'Diploma or GED' ? 'The GED counts.' : 'Any accredited school works.', degree))
  }
  if (c.major) {
    const major = edu.current?.major ?? collegeDegree(life)?.major ?? latestDegree(life)?.major ?? null
    out.push(must('Major', !!major && c.major.includes(major), major ? majorById(major).name : 'None', undefined, c.major.slice(0, 3).map(m => majorById(m).name).join(', ').replace(/, ([^,]*)$/, ' or $1')))
  }
  if (c.degree) out.push(must('Degree', c.degree.some(p => edu.degrees.some(d => d.schoolType === p)), c.degree.some(p => edu.degrees.some(d => d.schoolType === p)) ? 'Yes' : 'No', undefined, c.degree.map(p => gradProgram(p)!.short).join(' or ')))
  if (c.clean) out.push(must('Clean record', !('record' in life.memory.flags), 'record' in life.memory.flags ? 'No' : 'Yes', 'A conviction closes this door.'))
  if (c.gpa) out.push(atLeast('GPA', c.gpa[0], currentGpa(life), 0.12, gpaText, STUDENT_TIP))
  if (c.internship) out.push(must(INTERN[c.internship[0]] ?? 'Internship', c.internship.some(i => edu.internships.includes(i)), c.internship.some(i => edu.internships.includes(i)) ? 'Yes' : 'No', 'Aim for one from sophomore year on.'))
  if (c.pop) out.push(atLeast('Popularity', c.pop[0], edu.pop, 10, whole, 'Things to do at school, a club and how you look all raise it.'))
  if (c.athletic) out.push(atLeast('Athletic', c.athletic[0], athletic(life), 4, whole, 'Training and health raise it.'))
  if (c.pro) out.push(atLeast('Seasons as a pro', c.pro[0], life.sport.pro?.seasons ?? 0, 0, whole, 'On a roster in the NFL, NBA or WNBA.'))
  if (c.ball) out.push(atLeast('Seasons of college ball', c.ball[0], collegeSeasons(life), 0, whole, 'Any four-year school counts.'))
  if (c.fans) out.push(atLeast('Fans', c.fans[0], life.sport.pro?.fans ?? 0, 0, whole, 'People have to know your name.'))
  if (c.club) out.push(must('Club', !!edu.club && c.club.includes(edu.club), edu.club ? clubById(edu.club).name : 'None', undefined, c.club.map(x => clubById(x).name).join(' or ')))
  if (c.network) out.push(atLeast('Network', c.network[0], edu.network, 6, whole, 'Clubs, better-known schools and years at work build it.'))
  for (const [group, n] of Object.entries(c.exp ?? {})) out.push(atLeast(`Years in ${GROUPS[group]}`, n, career.exp[group] ?? 0, 0, whole))
  for (const [group, n] of Object.entries(c.hard ?? {})) out.push(atLeast('Years of Work Harder', n, hardYears(life, group), 0, whole, 'Every year on Work Harder counts, and it stays on your record.'))
  for (const [id, n] of Object.entries(c.trackYears ?? {})) out.push(atLeast(`Years in ${inline(trackById(id).name)}`, n, career.trackYears[id] ?? 0, 0, whole))
  if (c.expYears !== undefined) out.push(atLeast('Years of work', c.expYears, career.expYears, 0, whole))
  for (const l of c.license ?? []) out.push(must(LICENSES[l], career.licenses.includes(l), career.licenses.includes(l) ? 'Yes' : 'No', HOW[l]))
  if (c.perf) out.push(atLeast(career.job?.firm ? 'How well yours runs' : 'Performance', c.perf[0], career.perf, PROMOTION.close, whole, 'Work Harder raises it every year.'))
  if (c.car) out.push(must('Car', !!life.garage.length, life.garage.length ? 'Yes' : 'No', 'Cars are under Activities, then Shopping.'))
  if (c.carCondition && life.garage[0]) out.push(atLeast('Car condition', c.carCondition[0], life.garage[0].condition, 0, whole, 'Fix it up or drive something newer.'))
  if (c.aero?.judge) out.push(atLeast('Engineering judgment', c.aero.judge[0], career.aero?.judge ?? 0, 0, whole, JUDGE_TIP))
  if (c.cash) out.push(atLeast('Cash', c.cash[0], life.money.cash, 0, money))
  if (c.credit) out.push(atLeast('Credit score', c.credit[0], life.credit, 0, whole, 'Paying everything on time raises it.'))
  for (const [key, range] of Object.entries(c.stats ?? {})) out.push(atLeast(STAT[key as StatKey], range![0], life.stats[key as StatKey], 6, whole, key === 'reputation' ? 'Strong reviews and promotions build it.' : key === 'health' ? 'Use your free time for fitness.' : undefined))
  return out
}

/** A five-year bar from finance work after a securities case. It ends. */
export const barLeft = (life: Life) => ('barred' in life.memory.flags ? Math.max(0, 5 - (life.turn - life.memory.flags.barred)) : 0)
const FINANCE = ['banking', 'finance', 'accounting']

/** The highest level you have already held in a career. That door stays open. */
export const heldLevel = (life: Life, careerId: string) => (life.memory.flags[`held_${careerId}`] ?? -1)

/** A parent in the field opens the door a little. It never stands in for a degree or a license. */
function eased(c: Cond): Cond {
  if (!c.network && !c.gpa) return c
  const H = HAPPEN.help
  return { ...c, ...(c.network ? { network: [Math.max(0, c.network[0] - H.network), c.network[1]] } : {}), ...(c.gpa ? { gpa: [Math.max(0, Math.round((c.gpa[0] - H.gpa) * 100) / 100), c.gpa[1]] } : {}) }
}
export const knows = (p: Person): Need => must('Family', true, `Your ${p.role} works in this`, HAPPEN.help.note.replace('{role}', p.role), 'Helps, not required')

export function entryStanding(life: Life, def: CareerDef, level: number, lateral = false): Standing {
  if (isCoach(def.id)) return coachStanding(life, level)
  const extra: Need[] = barLeft(life) > 0 && FINANCE.includes(def.group) ? [must('Clean industry record', false, `${years(barLeft(life))} left on your bar`)] : []
  if (def.onlyCities && !def.onlyCities.includes(life.city)) extra.push(must('Location', true, `you are in ${cityById(life.city).name}`, 'You would move for it.', def.onlyCities.map(c => cityById(c).name).join(', ').replace(/, ([^,]*)$/, ' or $1')))
  if ((lateral || heldLevel(life, def.id) >= level) && !def.startCost) return judge([must('Experience', true, 'You have done this job before', undefined, 'Done it before'), ...extra])
  const kin = parentIn(life, def.id)
  const list = [...def.entries.filter(e => e.level === level).map(e => judge([...condNeeds(life, kin ? eased(e.when) : e.when), ...(kin && eased(e.when) !== e.when ? [knows(kin)] : []), ...extra])), ...exitsInto(life, def.id, level).map(x => judge([...x.standing.needs, ...extra]))]
  const rank = (s: Standing) => (s.status === 'ready' ? 100 : s.status === 'close' ? 50 + s.odds : -s.needs.filter(n => !n.ok).length)
  return list.sort((a, b) => rank(b) - rank(a))[0] ?? judge([must('Path', false, 'Promotion only')])
}
/** The best level you could walk into, or the lowest one with what is missing. */
export function bestLevel(life: Life, def: CareerDef): { level: number; standing: Standing } {
  const levels = isCoach(def.id) ? [4, 3, 2, 1, 0] : [...new Set([...def.entries.map(e => e.level), ...exitsInto(life, def.id).map(x => x.level), ...(heldLevel(life, def.id) >= 0 ? [heldLevel(life, def.id)] : [])])].sort((a, b) => b - a)
  const all = levels.map(level => ({ level, standing: entryStanding(life, def, level) }))
  return all.find(x => x.standing.status === 'ready') ?? all.find(x => x.standing.status === 'close') ?? all[all.length - 1]
}

/** A top job has one seat and somebody else decides. Meeting everything gets you considered, and each year they may say yes. */
export interface Seat { line: string; passed: string; odds: number; tries: number; left: number }
function seatFor(life: Life, bar: number, line: string, passed: string, base?: number, summit = false): Seat {
  const cfg = base ? { ...PROMOTION.seat, odds: base, best: base + PROMOTION.seat.best - PROMOTION.seat.odds } : PROMOTION.seat
  const seat = life.career.job!.seat
  // One person holds a seat past the usual end of the ladder. It comes up again, so they never close the door on you
  if (summit) return { line, passed, odds: seat?.won ? 1 : Math.round(clamp(base! + (life.career.perf - bar) * 0.004, base!, base! * 1.6) * 100) / 100, tries: 0, left: 99 }
  const odds = seat?.won ? 1 : Math.round(clamp(cfg.odds + (life.career.perf - bar) * cfg.perPoint, cfg.odds, cfg.best) * 100) / 100
  return { line, passed, odds, tries: seat?.tries ?? 0, left: seat?.won ? 1 : Math.max(0, cfg.tries - (seat?.tries ?? 0)) }
}

/** Somebody at the top is moving you up. It lasts as long as the work does. */
export const onFastTrack = (life: Life) => (life.memory.flags.star ?? -1) > life.turn
/** What the next step up asks for at the job you have. */
export function promotionStanding(life: Life): { standing: Standing; title: string; level: number; seat: Seat | null } | null {
  const job = life.career.job
  if (!job) return null
  const def = careerById(job.careerId)
  if (isCoach(def.id)) {
    const step = coachStep(life)
    return step && { standing: judge([atLeast('Years at this level', 1, job.yearsAtLevel, 0, whole), atLeast('Performance', def.levels[job.level].ready ?? 60, life.career.perf, PROMOTION.close, whole, 'Work Harder raises it every year.'), ...step.needs]), title: inline(coachTitle(life, step.level)), level: step.level, seat: null }
  }
  // Nobody promotes an owner. The business gets bigger or it does not
  if (def.selfEmployed || job.own) return null
  // An aerospace company has its own steps and its own usual years. The rules come from the closest row of the plain ladder
  const e = isAero(def.id) ? employerOf(job.employer) : null
  const after = e ? stepAfter(e, def.id, job.level) : null
  if (e && !after) return null
  const to = after?.level ?? job.level + 1
  const lv = e ? { ...def.levels[ruleRow(e, def.id, job.level)], minYears: stepAt(e, def.id, job.level)?.years ?? def.levels[job.level].minYears } : def.levels[job.level]
  const next = def.levels[e ? ruleRow(e, def.id, to) : to]
  if (!next || lv.special === 'apprentice' || lv.special === 'resident') return null
  const fast = onFastTrack(life)
  const rules = fast && next.needs?.hard ? { ...next.needs, hard: Object.fromEntries(Object.entries(next.needs.hard).map(([g, n]) => [g, Math.ceil(n * INTERVIEWS.star.cut)])) } : next.needs ?? {}
  const needs = [
    atLeast('Years at this level', fast ? Math.min(1, lv.minYears) : lv.minYears, job.yearsAtLevel, 0, whole),
    atLeast('Performance', lv.ready ?? 60, life.career.perf, PROMOTION.close, whole, 'Work Harder raises it every year.'),
    ...condNeeds(life, rules), ...promoNeeds(life, to),
  ]
  const seat = next.seat ? seatFor(life, lv.ready ?? 60, next.seat, next.passed!, next.odds, next.summit) : null
  if (seat && fast) seat.odds = Math.min(1, seat.odds + INTERVIEWS.star.seat)
  if (seat && !seat.left) needs.push(must('A fresh start', false, `Passed over ${PROMOTION.seat.tries} times here`, 'This employer has made up its mind. Take the same job somewhere else and they will look at you again.', 'New employer'))
  return { standing: judge(needs), title: inline(e ? jobTitle(life, def.id, to) : next.title), level: to, seat }
}
export function raiseStanding(life: Life, top: number): Standing | null {
  const job = life.career.job
  if (!job || job.own) return null
  return judge([
    atLeast('Years in the job', 1, job.years, 0, whole), atLeast('Performance', PROMOTION.raiseNeed, life.career.perf, PROMOTION.raiseClose, whole),
    must('Room in the pay range', job.pay < top - 1, clamp(job.pay, 0, 1e9) < top - 1 ? 'Yes' : 'At the top', 'The next step is a promotion.'),
  ])
}
