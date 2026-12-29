import { GRAD_PROGRAMS, LOANS, NAMES, SCHOOLS, balance, cityById, gradProgram, majorById, programName, schoolType, type SchoolType } from '../data'
import type { Enrollment, Life } from '../types'
import { bump, clamp, eduRank, logistic, money, say, uid, win } from '../util'
import { stream, type Rng } from '../rng'
import { collegeDegree, currentGpa } from '../cond'
import { addStudentLoan, startRepayment } from './loans'
import { boardsAndRank, matchDay } from '../careers/medicine'
import { graduationCard } from './career'

export function schoolNameFor(life: Life, typeId: string, rng: Rng): string {
  const state = cityById(life.city).state
  const s = NAMES.schools
  if (typeId === 'ivy') return rng.pick(s.ivy)
  if (typeId === 'private') return rng.pick(s.private)
  if (typeId === 'med') return rng.chance(0.4) ? rng.pick(s.medical) : `${s.public[state as keyof typeof s.public]} College of Medicine`
  if (typeId === 'community') return s.community[state as keyof typeof s.community]
  if (typeId === 'out_state') return rng.pick(Object.entries(s.public).filter(([k]) => k !== state).map(([, v]) => v))
  if (typeId === 'macc') return collegeDegree(life)?.schoolName ?? s.public[state as keyof typeof s.public]
  return s.public[state as keyof typeof s.public]
}

/** 0 to 100: how strong an application looks. */
export const academicIndex = (life: Life) => clamp(life.stats.smarts * 0.62 + life.stats.discipline * 0.33 + life.edu.network * 0.05 + 3, 0, 100)

export function admissionOdds(life: Life, programId: string): number {
  const scale = balance(life).school.admitScale
  const grad = gradProgram(programId)
  if (programId === 'med') return clamp(medOdds(life) * scale, 0.01, 0.95)
  if (grad) return clamp(0.86 + (currentGpa(life) - 3.2) * 0.3, 0.2, 0.97)
  const t = schoolType(programId).tuning
  if (programId === 'community') return 1
  const gap = academicIndex(life) - t.needIndex
  if (programId === 'ivy') return clamp((gap < -14 ? 0.002 : t.admit * Math.exp(gap / 7.5)) * scale, 0.002, 0.42)
  const transfer = life.edu.level === 'associate' && programId === 'in_state' ? 0.6 : 0
  return clamp(logistic(Math.log(t.admit / (1 - t.admit)) + gap / 8.5 + transfer) * scale, 0.02, 0.97)
}
export function medOdds(life: Life): number {
  const m = SCHOOLS.medSchool
  const gpa = collegeDegree(life)?.gpa ?? currentGpa(life)
  const x = m.baseLogit + (gpa - m.gpaCenter) * m.gpaWeight + ((life.edu.mcat ?? 480) - m.mcatCenter) * m.mcatWeight + (life.edu.network - 30) / 90 - (life.memory.flags.med_rejections ?? 0) * m.reapplyWeight
  return logistic(x)
}

export interface CostQuote { budget: number; grants: number; yearly: number; family: number; you: number; tuition: number }
export function costQuote(life: Life, programId: string): CostQuote {
  const grad = gradProgram(programId)
  const aid = SCHOOLS.aid[life.wealth]
  if (grad) {
    const family = life.wealth === 'wealthy' ? 0.7 : life.wealth === 'comfortable' ? 0.2 : 0
    return { budget: grad.budget, grants: 0, yearly: grad.budget, family: Math.round(grad.budget * family), you: Math.round(grad.budget * (1 - family)), tuition: grad.tuition }
  }
  const type: SchoolType = schoolType(programId)
  const homeSaves = life.housing === 'parents' && (programId === 'community' || programId === 'in_state') ? (type.budget - type.tuition) * 0.5 : 0
  const merit = programId === 'ivy' ? 0 : clamp((academicIndex(life) - 62) / 38, 0, 1) * SCHOOLS.aid.meritMax * type.budget
  const need = (type.budget - type.net) * aid.grantBoost
  const grants = Math.min(need + merit, type.budget * 0.97)
  const yearly = Math.max(type.budget * 0.03, type.budget - grants - homeSaves)
  const family = yearly * aid.familyPays
  return { budget: type.budget, grants: Math.round(grants), yearly: Math.round(yearly), family: Math.round(family), you: Math.round(yearly - family), tuition: type.tuition }
}

export function enroll(life: Life, programId: string, major: string | null, schoolName: string) {
  const grad = gradProgram(programId)
  const type = grad ? null : schoolType(programId)
  const cost = costQuote(life, programId)
  const level = (grad ? grad.level : programId === 'community' ? 'associate' : 'bachelor') as Enrollment['level']
  const carried = level === 'bachelor' ? Math.min(life.edu.credits, 90) : 0
  life.edu.current = {
    programId, level, schoolName, major: grad ? (major ?? collegeDegree(life)?.major ?? null) : major, year: 1, credits: carried,
    needed: level === 'associate' ? 60 : level === 'bachelor' ? 120 : (grad!.years) * 30, gpaSum: 0, gpaYears: 0, probation: 0,
    yearlyCost: cost.yearly, familyShare: cost.family, tuition: cost.tuition,
  }
  life.edu.accepted = null
  if (type) {
    if (life.housing !== 'parents' || !['community', 'in_state'].includes(programId)) life.housing = programId === 'community' ? life.housing : 'campus'
    life.edu.network = clamp(life.edu.network + type.tuning.network, 0, 100)
    if (level === 'bachelor') life.edu.internTarget = defaultIntern(major)
  }
  for (const loan of life.money.loans) if (['federal', 'grad', 'private'].includes(loan.kind)) loan.status = 'school'
  say(life, 'school', `Started at ${schoolName}${major && !grad ? `, majoring in ${majorById(major).name.toLowerCase()}` : grad ? `: ${grad.name.toLowerCase()}` : ''}. About ${money(cost.you)} a year is on you after aid${cost.family > 500 ? ` and ${money(cost.family)} from your family` : ''}.`)
}
export function defaultIntern(major: string | null): string {
  if (major === 'accounting') return 'accounting'
  if (major === 'finance' || major === 'economics') return 'finance'
  if (major === 'education') return 'teaching'
  return 'field'
}

export const canStudyMcat = (life: Life) => {
  const now = life.edu.current
  return life.edu.premed && ((now?.level === 'bachelor' && now.credits >= 60) || (!!collegeDegree(life) && !life.edu.current)) && !life.career.licenses.includes('physician')
}

/** One school year: grades, internship, cost, borrowing and graduation. Returns wages from student work. */
export function schoolYear(life: Life): { earned: number; borrowed: number; paid: number } {
  const now = life.edu.current
  if (!now) return { earned: 0, borrowed: 0, paid: 0 }
  const cfg = balance(life).school
  const rng = stream(life, 'school')
  const { effort } = life.edu
  const grad = gradProgram(now.programId)
  const ease = grad ? -0.1 : schoolType(now.programId).tuning.gradeEase
  const hard = grad ? (now.programId === 'med' ? 0.3 : 0.1) : majorById(now.major ?? 'english').hard + (life.edu.premed ? 0.1 : 0)
  const s = life.stats
  const raw = cfg.gpaBase + s.smarts * cfg.gpaSmarts + s.discipline * cfg.gpaDiscipline + effort.grades * cfg.gpaEffort + ease - hard - Math.max(0, s.stress - 60) * cfg.gpaStress * 2 + rng.normal(0, cfg.gpaNoise)
  const gpa = clamp(Math.round(raw * 100) / 100, 0.4, 4)
  now.gpaSum += gpa
  now.gpaYears++
  const total = now.gpaSum / now.gpaYears
  const heavyWork = effort.work >= 6 ? 6 : 0
  const earnedCredits = grad ? 30 : gpa < cfg.failGpa ? 12 : gpa < 2 ? 22 : 30 - heavyWork
  now.credits += earnedCredits
  if (!grad) life.edu.credits += earnedCredits
  else if (now.programId === 'macc') life.edu.credits += 30
  bump(life, 'smarts', 0.7 + effort.grades * 0.12)
  bump(life, 'happiness', (effort.social - 2) * 0.9)
  life.edu.network = clamp(life.edu.network + effort.network * 2.6 + effort.social * 0.7, 0, 100)
  if (eduRank[life.edu.level] < 2) life.edu.level = 'some'

  // Paying for it
  const wages = effort.work * SCHOOLS.studentJob.payPerPoint * (grad ? 0.4 : 1)
  let owed = Math.max(0, now.yearlyCost - now.familyShare - wages * 0.9)
  let borrowed = 0
  const limits = LOANS.student
  if (owed > 0) {
    const prior = (kinds: string[]) => life.money.loans.filter(l => kinds.includes(l.kind)).reduce((a, l) => a + l.original, 0)
    if (grad) {
      const pro = grad.loan === 'professional'
      const cap = Math.max(0, Math.min(pro ? limits.professionalYearly : limits.gradYearly, (pro ? limits.professionalTotal : limits.gradTotal) - prior(['grad'])))
      const take = Math.min(owed, cap)
      addStudentLoan(life, 'grad', take)
      owed -= take
      borrowed += take
    } else {
      const cap = Math.max(0, Math.min(limits.undergradYearly[Math.min(now.year, 5) - 1], limits.undergradTotal - prior(['federal'])))
      const take = Math.min(owed, cap)
      addStudentLoan(life, 'federal', take)
      owed -= take
      borrowed += take
    }
    const fromCash = Math.min(owed, Math.max(0, life.money.cash - 1500))
    life.money.cash -= fromCash
    owed -= fromCash
    if (owed > 0) {
      addStudentLoan(life, 'private', owed)
      borrowed += owed
    }
  } else life.money.cash += Math.max(0, wages * 0.9 - (now.yearlyCost - now.familyShare))

  // Internships
  if (now.level === 'bachelor' && now.credits >= 60 && effort.network + effort.grades > 0) intern(life, total, rng)

  const label = grad ? `${ordinal(now.year)} year of ${grad.name.toLowerCase()}` : ['Freshman', 'Sophomore', 'Junior', 'Senior'][now.year - 1] ? `${['Freshman', 'Sophomore', 'Junior', 'Senior'][now.year - 1]} year` : `Year ${now.year}`
  say(life, 'school', `${label}: ${gpa.toFixed(2)} GPA${now.gpaYears > 1 ? `, ${total.toFixed(2)} overall` : ''}.${borrowed > 0 ? ` You borrowed ${money(borrowed)}.` : ''}`)

  if (gpa < cfg.failGpa) {
    now.probation++
    if (now.probation >= cfg.probationYears) {
      say(life, 'bad', `${now.schoolName} dismissed you for low grades. The credits stay on your record and so do the loans.`)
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
  if (now.credits >= now.needed) graduate(life, total)
  return { earned: wages, borrowed, paid: now.yearlyCost }
}

function intern(life: Life, gpa: number, rng: Rng) {
  const { edu } = life
  const cfg = balance(life).school
  const target = edu.internTarget
  if (edu.internships.includes(target)) {
    edu.network = clamp(edu.network + 4, 0, 100)
    return
  }
  const elite = schoolType(edu.current!.programId).tuning.elite
  let odds = cfg.internBase + (gpa - 3) * 0.35 + edu.network / 180 + edu.effort.network * 0.035
  if (target === 'banking') odds = gpa < 3.4 ? 0.005 : (0.05 + elite * 0.3) * clamp((gpa - 3.3) * 2.2, 0.15, 1.5) * clamp(edu.network / 50, 0.25, 1.7)
  if (rng.chance(clamp(odds, 0.005, 0.92))) {
    edu.internships.push(target)
    edu.network = clamp(edu.network + 9, 0, 100)
    const pool = target === 'banking' ? NAMES.employers.big_bank : target === 'accounting' ? NAMES.employers.big_accounting : target === 'teaching' ? null : NAMES.employers.big_corporate
    const pay = target === 'banking' ? 19000 : target === 'teaching' ? 1500 : 9000
    life.money.cash += pay * 0.6
    say(life, 'good', pool ? `You landed a summer internship at ${rng.pick(pool)} and kept ${money(pay * 0.6)} of the pay.` : `You student-taught for a semester at ${NAMES.employers.school_district[0].replace('{city}', cityById(life.city).name)}.`)
  } else if (target === 'banking') say(life, 'info', 'No banking internship this summer. Fewer than one in a hundred applicants get one at the big names.')
}

function graduate(life: Life, gpa: number) {
  const now = life.edu.current!
  const grad = gradProgram(now.programId)
  life.edu.degrees.push({ level: now.level, schoolName: now.schoolName, schoolType: now.programId, major: now.major, gpa: Math.round(gpa * 100) / 100, age: life.age })
  if (eduRank[now.level] > eduRank[life.edu.level]) life.edu.level = now.level
  const what = grad ? (now.programId === 'med' ? 'your MD' : `a ${grad.name.toLowerCase()}`) : now.level === 'associate' ? 'an associate degree' : `a degree in ${majorById(now.major!).name.toLowerCase()}`
  say(life, 'good', `You graduated from ${now.schoolName} with ${what} and a ${gpa.toFixed(2)} GPA.`)
  win(life, `Earned ${what} from ${now.schoolName}`, grad ? 60 : 35)
  bump(life, 'happiness', 8)
  bump(life, 'reputation', now.level === 'associate' ? 2 : 4)
  const program = now.programId
  finishSchool(life)
  if (program !== 'med' && !life.dead) graduationCard(life)
}

export function finishSchool(life: Life) {
  life.edu.current = null
  if (life.housing === 'campus') life.housing = 'roommates'
  if (!life.edu.accepted) startRepayment(life)
}

export function takeMcat(life: Life) {
  if (!life.edu.studyMcat || !canStudyMcat(life)) return
  const rng = stream(life, 'mcat')
  const s = life.stats
  const working = life.career.job ? 2.5 : 0
  const score = Math.round(clamp(rng.normal(488 + (s.smarts - 40) * 0.36 + (s.discipline - 40) * 0.14 + (currentGpa(life) - 3) * 5 - working, 4.2), 472, 528))
  const best = Math.max(score, life.edu.mcat ?? 0)
  say(life, score >= 511 ? 'good' : 'school', `You sat for the MCAT and scored ${score}.${life.edu.mcat && score < life.edu.mcat ? ` Schools will still see your ${life.edu.mcat}.` : score >= 511 ? ' That is a competitive score.' : score < 503 ? ' Most accepted students score higher.' : ''}`)
  life.edu.mcat = best
  life.edu.studyMcat = false
  bump(life, 'stress', 6)
}

/** Apply to a school right now. One try per school type per year. */
export function applySchool(life: Life, programId: string, major: string | null, quiet = false): boolean {
  life.edu.tried[programId] = life.turn
  const rng = stream(life, `apply-${programId}`)
  const name = schoolNameFor(life, programId, rng)
  if (programId === 'med') life.money.cash -= SCHOOLS.medSchool.applyCost
  if (!rng.chance(admissionOdds(life, programId))) {
    if (programId === 'med') life.memory.flags.med_rejections = (life.memory.flags.med_rejections ?? 0) + 1
    say(life, 'bad', programId === 'med' ? 'Every medical school you applied to said no this cycle. The applications alone cost you $3,500.' : `${name} turned you down.`)
    if (!quiet) bump(life, 'happiness', programId === 'med' ? -8 : -3)
    return false
  }
  if (quiet) {
    say(life, 'good', `${name} said yes.`)
    enroll(life, programId, major, name)
    return true
  }
  if (life.edu.current && gradProgram(programId)) {
    life.edu.accepted = { programId, schoolName: name }
    say(life, 'good', `${name} accepted you. Your seat is waiting when you graduate.`)
    return true
  }
  const cost = costQuote(life, programId)
  life.pending.push({
    id: uid(life, 'p'), kind: 'school', title: `${name} said yes`,
    text: `${programName(programId)}, ${gradProgram(programId)?.years ?? Math.ceil((120 - Math.min(life.edu.credits, 90)) / 30)} year${(gradProgram(programId)?.years ?? 4) === 1 ? '' : 's'}. After aid it costs about ${money(cost.yearly)} a year. ${cost.family > 500 ? `Your family can cover ${money(cost.family)} of that. ` : ''}Whatever work and savings don't cover, you borrow.${life.career.job ? ' You would leave your job.' : ''}`,
    options: [{ id: 'yes', label: 'Enroll', detail: `About ${money(cost.you)} a year on you` }, { id: 'no', label: 'Turn it down' }],
    data: { programId, major, schoolName: name },
  })
  return true
}
export const ordinal = (n: number) => ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'][n - 1] ?? `Year ${n}`

/** Which programs you could apply to right now, and why not. */
export function schoolChoices(life: Life): { id: string; name: string; odds: number; blocked: string | null }[] {
  const { edu } = life
  const out: { id: string; name: string; odds: number; blocked: string | null }[] = []
  const tried = (id: string) => (edu.tried[id] === life.turn ? 'You already applied this year.' : null)
  const rank = eduRank[edu.level]
  if (!edu.current && rank < 4) {
    for (const type of SCHOOLS.types) {
      if (type.id === 'community' && rank >= 3) continue
      out.push({ id: type.id, name: type.name, odds: admissionOdds(life, type.id), blocked: rank < 1 ? 'You need a diploma or GED first.' : tried(type.id) })
    }
  }
  const finishing = edu.current?.level === 'bachelor' && edu.current.credits >= 90
  for (const g of GRAD_PROGRAMS) {
    if (edu.degrees.some(d => d.schoolType === g.id) || edu.current?.programId === g.id || edu.accepted) continue
    if (!collegeDegree(life) && !finishing) continue
    const major = edu.current?.major ?? collegeDegree(life)?.major
    if (g.majors && !g.majors.includes(major ?? '')) continue
    let blocked = tried(g.id)
    const gpa = finishing ? currentGpa(life) : (collegeDegree(life)?.gpa ?? 0)
    if (!blocked && gpa < g.minGpa) blocked = `Needs a ${g.minGpa.toFixed(1)} GPA. Yours is ${gpa.toFixed(2)}.`
    if (!blocked && g.id === 'med' && edu.mcat === null) blocked = edu.premed ? 'You need an MCAT score. Turn on MCAT study, then age up.' : 'You need the pre-med track and an MCAT score.'
    out.push({ id: g.id, name: g.name, odds: admissionOdds(life, g.id), blocked })
  }
  return out
}
