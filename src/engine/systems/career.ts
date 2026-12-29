import {
  APPRENTICE, CAREERS, CITIES, EFFORTS, NAMES, PEOPLE, RESIDENT_PAY, balance, careerById, cityById, majorById, schoolType, specialtyById,
  type CareerDef, type LevelDef,
} from '../data'
import type { Job, Life, Opening, PendingOption } from '../types'
import { band, bandPosition, bump, clamp, cityCost, eduRank, inline, lerp, money, regret, round, say, uid, win, withArticle } from '../util'
import { stream, type Rng } from '../rng'
import { collegeDegree, currentGpa, isResident, meets } from '../cond'
import { SCHOOLS } from '../data'
import { admissionOdds } from './school'
import { apprenticeYear, masterCard } from '../careers/trade'
import { partnerCard } from '../careers/accounting'
import { attendingCard } from '../careers/medicine'

export const effortOptions = (careerId: string) => EFFORTS[careerById(careerId).effort]
export const effortOf = (life: Life) => {
  const job = life.career.job
  return job ? effortOptions(job.careerId).options.find(o => o.id === life.career.effort)! : null
}

/** The pay range for a level, adjusted for city, major, specialty and school. */
export function payBand(life: Life, careerId: string, level: number, city: string, specialty?: string | null): [number, number, number] {
  const def = careerById(careerId)
  const lv = def.levels[level]
  let base = lv.pay as number[]
  if (lv.special === 'specialtyPay') {
    const pay = specialtyById(specialty ?? 'family').pay
    base = base.map(p => p * pay)
  }
  if (def.payFromMajor) {
    const major = majorById(collegeDegree(life)?.major ?? 'english')
    const anchor = lv.special === 'early' ? major.early : lv.special === 'between' ? (major.early + major.mid) / 2 : major.mid
    base = base.map(p => p * anchor)
  }
  const place = 1 + (cityCost(city) - 1) * def.cityAdjust
  const degree = collegeDegree(life)
  const bumpable = ['accounting', 'finance', 'field'].includes(def.group) && degree && life.career.expYears < 12
  const school = bumpable ? 1 + schoolType(degree.schoolType).tuning.payBump : 1
  return base.map(p => p * place * school) as [number, number, number]
}

export function jobTitle(life: Life, careerId: string, level: number, specialty?: string | null): string {
  const def = careerById(careerId)
  if (def.payFromMajor) return majorById(collegeDegree(life)?.major ?? 'english').jobs[level]
  if (careerId === 'medicine' && specialty) {
    const s = specialtyById(specialty)
    return level === 0 ? `Resident, ${inline(s.name)}` : level === 1 ? s.title : `Chief of ${inline(s.name)}`
  }
  return def.levels[level].title
}

function bestEntry(life: Life, def: CareerDef) {
  let best: CareerDef['entries'][number] | null = null
  for (const entry of def.entries) if (meets(life, entry.when) && (!best || entry.level > best.level || (entry.level === best.level && entry.odds > best.odds))) best = entry
  return best
}

export function employerName(pool: string, city: string, rng: Rng): string {
  const list = NAMES.employers[pool as keyof typeof NAMES.employers]
  return rng.pick(list).replace('{city}', cityById(city).name)
}

function openingOdds(life: Life, def: CareerDef, entry: CareerDef['entries'][number], bar: number): number {
  const eco = balance(life).economy.phases[life.world.phase]
  const { career, edu } = life
  let odds = entry.odds * eco.hire * (1 - bar)
  const group = def.group === 'banking' ? 'banking' : def.group
  const seasoned = (career.exp[group] ?? 0) >= 1 || entry.level > 0
  if (entry.elite) {
    const degree = collegeDegree(life)
    const elite = degree ? schoolType(degree.schoolType).tuning.elite : 0.2
    odds *= (0.45 + 0.8 * elite) * clamp(0.55 + edu.network / 120, 0.5, 1.3)
  }
  if (seasoned) odds *= clamp(0.55 + (career.perf - 35) / 60, 0.3, 1.35) * clamp(0.8 + life.stats.reputation / 260, 0.8, 1.2)
  else if (eduRank[edu.level] >= 4 && !['retail', 'office', 'trade'].includes(def.group)) {
    const target = def.group === 'banking' ? 'banking' : def.group
    odds *= clamp(1 + (currentGpa(life) - 3.1) * 0.45 + (edu.internships.includes(target) ? 0.3 : 0) + (edu.network - 25) / 260, 0.35, 1.5)
  }
  if ('record' in life.memory.flags) odds *= 0.45
  // A gap on the resume makes the next job harder to get
  if (career.unemployedYears > 1 && !['retail', 'office'].includes(def.group)) odds *= Math.max(0.6, 1 - (career.unemployedYears - 1) * 0.08)
  return clamp(odds, 0.01, 0.97)
}

export function makeOpening(life: Life, def: CareerDef, entry: CareerDef['entries'][number], rng: Rng, specialty: string | null = null): Opening {
  const pool = rng.weighted(def.pools, p => p.weight)
  const city = def.onlyCities && !def.onlyCities.includes(life.city) ? rng.pick(def.onlyCities) : life.city
  const pay = payBand(life, def.id, entry.level, city, specialty)
  const { career, edu } = life
  const fresh = career.expYears < 2
  const quality = fresh ? (currentGpa(life) - 3.2) * 0.14 + (edu.internships.length ? 0.06 : -0.04) : (career.perf - 50) * 0.006 + (life.stats.reputation - 50) * 0.003
  let amount = band(pay, 0.5 + pool.shift + quality + rng.normal(0, 0.13))
  const current = career.job
  if (current && careerById(current.careerId).group === def.group && def.id !== 'electrical_contractor') amount = Math.max(amount, Math.min(current.pay * rng.range(1.03, 1.14), pay[2] * 1.06))
  return {
    id: uid(life, 'o'), careerId: def.id, level: entry.level, title: jobTitle(life, def.id, entry.level, specialty), employer: employerName(pool.pool, city, rng),
    pool: pool.pool, pay: round(amount, 250), city, odds: openingOdds(life, def, entry, pool.bar), stressShift: pool.stress, status: 'open', specialty,
  }
}

/** This year's openings. Refreshed every birthday and whenever you move or graduate. */
export function refreshOpenings(life: Life) {
  const rng = stream(life, 'openings', life.edu.degrees.length)
  const job = life.career.job
  const out: Opening[] = []
  if (!life.career.retired && !(life.edu.current && life.edu.current.level !== 'associate')) {
    for (const def of CAREERS) {
      const entry = bestEntry(life, def)
      if (!entry || ('barred' in life.memory.flags && ['banking', 'finance', 'accounting'].includes(def.group))) continue
      // Same line of work: a lateral move at your level. Partners and one-of-a-kind roles don't get those.
      if (job?.careerId === def.id && entry.level < job.level) {
        if (!def.levels[job.level].special) out.push(makeOpening(life, def, { ...entry, level: job.level, odds: 0.4 }, rng, job.specialty ?? null))
      } else out.push(makeOpening(life, def, entry, rng, def.id === 'medicine' ? life.edu.specialty : null))
      // Out of work: a step down is always on the table, and a store is always hiring
      if (!job && entry.level > 0) {
        const lower = def.entries.filter(e => e.level < entry.level && meets(life, e.when)).sort((a, b) => b.level - a.level || b.odds - a.odds)[0]
        if (lower && (def.id === 'retail' || (life.career.exp[def.group] ?? 0) > 0)) out.push(makeOpening(life, def, lower, rng))
      }
      if (def.group !== 'banking' && def.pools.length > 1 && rng.chance(0.45) && !(job?.careerId === def.id && entry.level < job.level)) out.push(makeOpening(life, def, entry, rng))
    }
  }
  life.career.openings = out.filter(() => !isResident(life)).sort((a, b) => b.pay - a.pay)
  life.career.applied = 0
}

export function endJob(life: Life, why: string) {
  const job = life.career.job
  if (!job) return
  life.career.history.push({ title: job.title, employer: job.employer, careerId: job.careerId, from: job.startAge, to: life.age, lastPay: Math.round(job.pay), why })
  life.career.job = null
  if (life.money.firmCapital > 0) {
    life.money.cash += life.money.firmCapital
    say(life, 'money', `The firm returned your ${money(life.money.firmCapital)} of partner capital.`)
    life.money.firmCapital = 0
  }
}

export function takeJob(life: Life, o: Pick<Opening, 'careerId' | 'level' | 'title' | 'employer' | 'pool' | 'pay' | 'city' | 'stressShift' | 'specialty'>, quiet = false) {
  const def = careerById(o.careerId)
  const rng = stream(life, 'boss', life.count)
  endJob(life, 'Moved on')
  if (life.edu.current && life.edu.current.level !== 'associate') life.edu.current = null
  if (def.startCost) life.money.cash -= def.startCost
  const moved = o.city !== life.city
  if (moved) {
    life.city = o.city
    if (life.housing === 'parents') life.housing = 'roommates'
  }
  const who = rng.pick(['she', 'he', 'they'] as const)
  const boss = `${rng.pick(PEOPLE.first[who])} ${rng.pick(PEOPLE.last)}`
  const job: Job = {
    careerId: o.careerId, level: o.level, title: o.title, employer: o.employer, pool: o.pool, pay: o.pay, yearsAtLevel: 0, years: 0,
    startAge: life.age, boss, stressShift: o.stressShift, specialty: o.specialty ?? null,
  }
  life.career.job = job
  life.career.retired = false
  life.career.unemployedYears = 0
  life.career.passedOver = 0
  life.career.perf = clamp(lerp(life.career.perf, 52, 0.5), 30, 80)
  life.career.peakPay = Math.max(life.career.peakPay, o.pay)
  life.career.openings = []
  if (!quiet) say(life, 'work', `${def.selfEmployed ? `You went out on your own as ${withArticle(o.title)}` : `You started as ${withArticle(o.title)} at ${o.employer}`} for ${money(o.pay)}${moved ? `, and moved to ${cityById(o.city).name}` : ''}.`)
}

/** How likely an application is to work, in words. */
export const oddsWord = (p: number) => (p >= 0.8 ? 'Very likely' : p >= 0.55 ? 'Good odds' : p >= 0.3 ? 'Toss-up' : p >= 0.12 ? 'Hard' : p >= 0.04 ? 'Long shot' : 'Very long shot')

export function offerCard(life: Life, o: Opening) {
  life.pending.push({
    id: uid(life, 'p'), kind: 'offer', title: `${o.employer.replace(/^your/, 'Your')} made an offer`,
    text: `${o.title}, ${cityById(o.city).name}. ${money(o.pay)} a year${o.city !== life.city ? ', and you would have to move' : ''}.${life.career.job ? ` You make ${money(life.career.job.pay)} now.` : ''}`,
    options: [{ id: 'yes', label: 'Accept', detail: money(o.pay) }, { id: 'counter', label: 'Ask for more', detail: 'Usually works. Sometimes the offer goes away.' }, { id: 'no', label: 'Turn it down' }],
    data: { opening: { ...o } },
  })
}

export function resolveOffer(life: Life, option: string, o: Opening) {
  const w = balance(life).work
  if (option === 'no') return say(life, 'choice', `You turned down ${o.employer}.`)
  if (option === 'counter') {
    const rng = stream(life, 'counter', life.count)
    const roll = rng.next()
    const win = clamp(w.counterWin + (life.stats.reputation - 50) / 250 + (life.career.perf - 50) / 250, 0.25, 0.8)
    if (roll < win) {
      o.pay = round(o.pay * (1 + rng.range(w.counterBump[0], w.counterBump[1])), 250)
      say(life, 'good', `They came back at ${money(o.pay)}.`)
    } else if (roll > 1 - w.counterLose) {
      say(life, 'bad', `${o.employer} went with someone else after you asked for more.`)
      return
    } else say(life, 'info', `${o.employer} held firm at ${money(o.pay)}. You took it.`)
  }
  takeJob(life, o)
}

/** The card you see right after a degree: real offers, plus grad school if it fits. */
export function graduationCard(life: Life) {
  refreshOpenings(life)
  const rng = stream(life, 'gradoffers')
  const seen = new Set<string>()
  const offers = life.career.openings.filter(o => {
    const boost = o.careerId === 'investment_banking' ? 1 : 1.3
    if (seen.has(`${o.careerId}${o.employer}`) || !rng.chance(Math.min(0.97, o.odds * boost))) return false
    seen.add(`${o.careerId}${o.employer}`)
    return true
  })
  if (!offers.length) offers.push(...life.career.openings.filter(o => ['field', 'office', 'retail'].includes(o.careerId)).slice(0, 1))
  const good = offers.filter(o => !['retail', 'office'].includes(o.careerId))
  // Career jobs first, but the everyday jobs stay on the table too
  const show = [...good.slice(0, 3), ...offers.filter(o => !good.includes(o)), ...good.slice(3)].slice(0, 4)
  const options: PendingOption[] = show.map((o, i) => ({ id: `job${i}`, label: o.title, detail: `${o.employer}, ${cityById(o.city).name}. ${money(o.pay)}` }))
  if (life.edu.accepted) options.unshift({ id: 'accepted', label: `Start at ${life.edu.accepted.schoolName}`, detail: 'Your seat is waiting' })
  const bachelor = collegeDegree(life)
  if (bachelor && !life.edu.accepted) {
    if (life.edu.mcat !== null && bachelor.gpa >= 3 && life.edu.tried.med !== life.turn) options.push({ id: 'med', label: 'Apply to medical school', detail: `${oddsWord(admissionOdds(life, 'med'))} with a ${life.edu.mcat} MCAT` })
    if (bachelor.major === 'accounting' && life.edu.tried.macc !== life.turn && !life.edu.degrees.some(d => d.level === 'master')) options.push({ id: 'macc', label: 'One more year: master\'s in accounting', detail: `Reaches the 150 credits for the CPA. About ${money(SCHOOLS.graduate[0].budget)}` })
  }
  if (life.edu.level === 'associate') options.push({ id: 'transfer', label: 'Transfer to a four-year school', detail: 'Your 60 credits come with you' })
  options.push({ id: 'none', label: 'Keep looking on your own', detail: 'Openings are on the Career tab' })
  life.pending.push({
    id: uid(life, 'p'), kind: 'graduate', title: show.length ? `${show.length} offer${show.length === 1 ? '' : 's'} on the table` : 'What now?',
    text: show.length ? 'You sent out dozens of applications. These are the ones that came back.' : 'Nothing came back yet. You can keep applying from the Career tab.', options, data: { offers: show },
  })
}

export interface WorkYear { salary: number; bonus: number; other: number }

/** One year of work: pay, bonus, review, layoffs, promotion and raise. */
export function workYear(life: Life): WorkYear {
  const { career } = life
  const w = balance(life).work
  const eco = balance(life).economy.phases[life.world.phase]
  const job = career.job
  if (!job) {
    if (!life.edu.current && !career.retired) career.unemployedYears++
    return { salary: 0, bonus: 0, other: 0 }
  }
  const def = careerById(job.careerId)
  const lv: LevelDef = def.levels[job.level]
  const rng = stream(life, 'work')
  const effort = effortOf(life)!
  const s = life.stats

  // Performance moves halfway toward this year's target
  const carless = !life.garage.length && !cityById(life.city).transit ? balance(life).transit.noCarPerf : 0
  const target = 50 + (s.smarts - 55) * 0.2 + (s.discipline - 50) * 0.3 + effort.perf - Math.max(0, s.stress - 66) * 0.45 + carless + rng.normal(0, 8)
  career.perf = clamp(career.perf * 0.45 + target * 0.55, 0, 100)
  career.expYears++
  career.exp[def.group] = (career.exp[def.group] ?? 0) + 1
  job.years++
  job.yearsAtLevel++

  // This year's pay
  let salary = job.pay * (1 + effort.pay)
  let bonus = 0
  if (def.swing) {
    const swing = clamp(1 + rng.normal(0, def.swing) + (life.world.phase === 'boom' ? 0.1 : life.world.phase === 'recession' ? -0.22 : 0) + (career.perf - 50) / 250, 0.35, 1.8)
    salary *= swing
    say(life, swing < 0.85 ? 'bad' : swing > 1.15 ? 'good' : 'work', swing < 0.85 ? `Slow year for the business. You cleared ${money(salary)}.` : swing > 1.15 ? `The phone never stopped. You cleared ${money(salary)}.` : `A steady year for the business. You cleared ${money(salary)}.`)
  }
  if (lv.bonus) {
    const rank = clamp((career.perf - 38) / 42 + rng.normal(0, 0.14), 0, 1)
    const share = lerp(lv.bonus[0], lv.bonus[1], rank) * eco.bonus
    bonus = round(job.pay * share, 1000)
    const bucket = rank > 0.68 ? 'Top bucket' : rank > 0.32 ? 'Middle bucket' : 'Bottom bucket'
    say(life, rank > 0.68 ? 'good' : rank > 0.32 ? 'work' : 'bad', `Bonus day. ${bucket}: ${money(bonus)}${life.world.phase === 'recession' ? ' in a bad year for deals' : life.world.phase === 'boom' ? ' in a hot market' : ''}.`)
    if (bonus > 400000) win(life, `A ${money(bonus)} bonus`, 70)
  } else if (career.perf >= 68 && !['retail', 'trade', 'teaching', 'medicine'].includes(def.group)) bonus = round(job.pay * 0.04, 100)

  if (lv.special === 'apprentice') return apprenticeYear(life, rng, salary)
  if (isResident(life)) {
    job.pay = RESIDENT_PAY[Math.min(job.years, RESIDENT_PAY.length - 1)]
    const years = specialtyById(job.specialty!).years
    if (job.years >= years) {
      career.licenses.push('physician')
      say(life, 'good', `You finished residency. ${years} years of ${inline(specialtyById(job.specialty!).name)} training, and you are finally the one who signs the chart.`)
      win(life, `Became ${withArticle(specialtyById(job.specialty!).title)}`, 95)
      bump(life, 'reputation', 8)
      attendingCard(life)
    }
    return { salary, bonus, other: 0 }
  }

  // Layoffs and firings
  const layoff = def.layoff * eco.layoff * w.layoffScale * clamp(1.6 - career.perf / 85, 0.35, 1.6)
  if (career.perf < w.firePerf && rng.chance(0.45)) {
    say(life, 'bad', `${job.employer} let you go. ${job.boss} said your work had not been there for a while, and you could not really argue.`)
    regret(life, `Fired from ${job.employer}`, 35)
    bump(life, 'happiness', -12)
    bump(life, 'reputation', -7)
    endJob(life, 'Fired')
    return { salary: salary * 0.7, bonus: 0, other: 0 }
  }
  if (rng.chance(layoff)) {
    const severance = round(job.pay * w.severance, 100)
    const ui = Math.min(18000, job.pay * w.unemploymentPay)
    say(life, 'bad', `${job.employer} cut ${life.world.phase === 'recession' ? 'a tenth of the company' : 'your team'} and your job went with it. You got ${money(severance)} in severance.`)
    bump(life, 'happiness', -10)
    bump(life, 'stress', 10)
    endJob(life, 'Laid off')
    return { salary: salary * 0.6, bonus: 0, other: severance + ui }
  }

  // Promotion
  if (job.yearsAtLevel >= lv.minYears && job.level < def.levels.length - 1) {
    const next = def.levels[job.level + 1]
    const stuck = Math.pow(w.stuckFade, Math.max(0, job.yearsAtLevel - lv.minYears - w.stuckYears))
    const odds = lv.promo * clamp(0.35 + (career.perf - 42) / 30, 0.06, 1.9) * clamp(eco.hire, 0.6, 1.1) * clamp(0.85 + s.reputation / 330, 0.85, 1.15) * stuck * w.promoScale
    if (rng.chance(clamp(odds, 0, 0.9))) {
      if (next.special === 'partner') {
        if (career.licenses.includes('cpa') && career.expYears >= 12) partnerCard(life)
      } else if (next.needs && !meets(life, next.needs)) {
        career.passedOver++
        say(life, 'bad', next.needs.license?.includes('cpa') ? `You were next in line for ${inline(next.title)}, but the firm will not promote anyone without a CPA license.` : `You were passed over for ${inline(next.title)}. You need a license first.`)
      } else {
        promote(life)
        return { salary, bonus, other: 0 }
      }
    }
  }
  if (lv.maxYears && job.yearsAtLevel >= lv.maxYears) {
    const severance = round(job.pay * 0.25, 1000)
    say(life, 'bad', `${job.employer} told you, politely, that there was no next step for you there. Up or out, and it was out. They paid you ${money(severance)} to leave quietly.`)
    bump(life, 'happiness', -8)
    endJob(life, 'Not promoted')
    return { salary, bonus, other: severance }
  }

  // Raise: 2% to 5% when performing, slowing near the top of the range
  const range = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const position = bandPosition(range, job.pay)
  const quality = clamp((career.perf - 40) / 38, 0, 1)
  const rate = (career.perf < 40 ? 0.004 : lerp(w.raise[0], w.raise[1], quality)) * eco.raise * (1 - w.raiseTopSlow * Math.pow(position, 1.6))
  job.pay = Math.round(job.pay * (1 + rate))
  career.peakPay = Math.max(career.peakPay, job.pay)
  if (job.careerId === 'electrician' || job.careerId === 'electrical_contractor') masterCard(life)
  return { salary, bonus, other: 0 }
}

export function promote(life: Life) {
  const job = life.career.job!
  const def = careerById(job.careerId)
  if (job.level >= def.levels.length - 1) return
  const before = job.pay
  job.level++
  job.yearsAtLevel = 0
  job.title = jobTitle(life, job.careerId, job.level, job.specialty)
  const range = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const t = clamp(0.22 + (life.career.perf - 50) / 130, 0.05, 0.55)
  job.pay = round(Math.max(before * 1.05, band(range, t)), 250)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
  life.career.passedOver = 0
  say(life, 'good', `Promoted to ${inline(job.title)} at ${job.employer}. Your pay goes from ${money(before)} to ${money(job.pay)}.`)
  win(life, `Made ${inline(job.title)}`, 25 + job.level * 9)
  bump(life, 'happiness', 6)
  bump(life, 'reputation', 4)
}

/** What a promotion takes right now, in plain words, for the Career screen. */
export function promotionOutlook(life: Life): string {
  const job = life.career.job
  if (!job) return ''
  const def = careerById(job.careerId)
  const lv = def.levels[job.level]
  if (lv.special === 'apprentice') return `Year ${job.years + 1} of ${APPRENTICE.years}. Then the journeyman exam.`
  if (isResident(life)) return `Year ${job.years + 1} of ${specialtyById(job.specialty!).years} in residency.`
  const next = def.levels[job.level + 1]
  if (!next) return 'Top of this ladder.'
  const title = jobTitle(life, job.careerId, job.level + 1, job.specialty)
  if (next.needs && !meets(life, next.needs)) return next.needs.license?.includes('cpa') ? `${title} needs a CPA license.` : `${title} needs a license you don't have yet.`
  if (job.yearsAtLevel < lv.minYears) return `Too early. ${title} usually takes ${lv.minYears} or more years at this level.`
  const perf = life.career.perf
  const push = lv.maxYears ? ` Up or out by year ${lv.maxYears}.` : ''
  if (perf >= 65) return `You are a real candidate for ${inline(title)}.${push}`
  if (perf >= 48) return `In the mix for ${inline(title)}, not a lock.${push}`
  return `Your reviews are holding you back from ${inline(title)}.${push}`
}
export const reviewWord = (perf: number) => (perf >= 72 ? 'Outstanding' : perf >= 58 ? 'Exceeds expectations' : perf >= 42 ? 'Meets expectations' : perf >= 28 ? 'Below expectations' : 'On thin ice')
export const cityOptions = () => [...CITIES].sort((a, b) => a.name.localeCompare(b.name))
