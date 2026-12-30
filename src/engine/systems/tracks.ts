// Specialties inside a career: picking one, changing your mind, extra training, and the doors each one opens.
import { plainTop, TRACKING, TRACKS, careerById, trackById, type Family, type Track } from '../data'
import type { Job, Life, Opening, PendingOption } from '../types'
import { band, bandPosition, big, bump, clamp, inline, money, round, say, tell, uid, win } from '../util'
import { repay } from './firm'
import { stream } from '../rng'
import { condNeeds } from '../standing'
import { atLeast, judge, missingLine, must, whole, type Standing } from '../req'
import { jobTitle, payBand } from './career'
import { meetCrew } from './contacts'
import { aeroLoad, employerOf, isAero, stepsOf } from '../careers/aero'

export const familyOf = (t: Track): Family => TRACKING.families.find(f => f.id === t.family)!
export const trackYears = (life: Life, id: string) => life.career.trackYears[id] ?? 0
const covers = (t: Track, careerId: string, specialty?: string | null) => t.careers.includes(careerId) && (!t.base || (!!specialty && t.base.includes(specialty)))
/** What you specialize in, if the job you have uses it. */
export function trackOf(life: Life, careerId = life.career.job?.careerId): Track | null {
  const t = life.career.track ? trackById(life.career.track) : null
  return t && careerId && covers(t, careerId, life.career.job?.specialty ?? life.edu.specialty) ? t : null
}
/** Every specialty the job you have can go into. */
export const tracksFor = (life: Life, job: Pick<Job, 'careerId' | 'specialty'> | null = life.career.job): Track[] => (job ? TRACKS.filter(t => covers(t, job.careerId, job.specialty) && (!t.hide || t.id === life.career.track || trackYears(life, t.id) > 0)) : [])
export const familyFor = (life: Life): Family | null => { const t = tracksFor(life)[0]; return t ? familyOf(t) : null }

const rampAt = (years: number) => TRACKING.pivot.ramp[Math.min(TRACKING.pivot.ramp.length - 1, Math.floor(years))]
/** What the specialty does to the pay range. A better paid one takes a few years to pay in full. A license on top adds more. */
export function trackPay(life: Life, t: Track | null, years = t ? trackYears(life, t.id) : 0): number {
  if (!t) return 1
  const plus = t.pay > 1 && !t.fellow ? (t.pay - 1) * rampAt(years) : t.pay - 1
  return 1 + plus + (t.boost && (t.boost.license ? life.career.licenses.includes(t.boost.license) : life.edu.degrees.some(d => d.schoolType === t.boost!.degree || d.schoolType === 'aero_phd')) ? t.boost.pay : 0)
}
/** Good and bad years for this corner of the business, for bonuses. */
export const trackSeason = (life: Life, t: Track | null) => (t ? 1 + (life.world.phase === 'recession' ? (t.slump ?? 0) : 0) + (life.world.trend ? (t.trend?.[life.world.trend.id] ?? 0) : 0) : 1)
/** Hours a week and stress that come with it, or with training for it. */
export const trackLoad = (life: Life) => {
  const training = life.career.training
  if (training) return TRACKING.fellow
  const t = trackOf(life)
  const place = aeroLoad(life)
  return { hours: (t?.hours ?? 0) + place.hours, stress: (t?.stress ?? 0) + place.stress }
}
/** The job with the specialty behind it: "Senior tax associate, SALT". */
export const fullTitle = (life: Life, job: Job = life.career.job!) => {
  if (life.career.training) return `Fellow, ${inline(trackById(life.career.training.track).name)}`
  const t = trackOf(life)
  return t && !t.title ? `${job.title}, ${t.tag}` : job.title
}

/** What a specialty asks for, as a checklist. */
export function trackStanding(life: Life, t: Track): Standing {
  const job = life.career.job
  const group = familyOf(t).group
  const needs = condNeeds(life, t.needs)
  if (trackYears(life, t.id) >= TRACKING.pivot.easy) return judge([must('Experience', true, 'You have done this before', undefined, 'Done it before')])
  if (t.after) needs.unshift(atLeast('Years in the field', t.after, life.career.exp[group] ?? 0, 0, whole))
  if (t.base && job && job.level !== 1) needs.push(must('Attending', false, job.level === 0 ? 'Still a resident' : 'You run the department', job.level === 0 ? 'Finish residency first.' : 'Chiefs keep the field they have.', 'Yes'))
  if (life.career.training) needs.push(must('Training', false, `${life.career.training.left} to go`, 'Finish the fellowship you are in.', 'Finished'))
  return judge(needs)
}

/** The step under yours. Aerospace companies skip some of the seats in management. */
const below = (job: Job) => (isAero(job.careerId) ? stepsOf(employerOf(job.employer), job.careerId).findLast(s => s.level < job.level)?.level ?? -1 : job.level - 1)
export interface Move { kind: 'first' | 'easy' | 'near' | 'back' | 'late' | 'step'; line: string; perf: number; restart: boolean; down: boolean }
/** What changing to this specialty costs. The first two years are free, then it costs time, and after that a level. */
export function moveCost(life: Life, t: Track): Move {
  const p = TRACKING.pivot
  const now = trackOf(life)
  const job = life.career.job
  const years = now ? trackYears(life, now.id) : 0
  if (!now) return { kind: 'first', line: 'Nothing to give up.', perf: 0, restart: false, down: false }
  if (years < p.easy + 1) return { kind: 'easy', line: `You are ${years ? `only ${years} year${years === 1 ? '' : 's'}` : 'brand new'} in, so moving is free.`, perf: 0, restart: false, down: false }
  if (trackYears(life, t.id) >= p.easy) return { kind: 'back', line: 'You have done this before, so it only takes a few months to catch up.', perf: p.nearPerf, restart: false, down: false }
  if (t.near.includes(now.id) || now.near.includes(t.id)) return { kind: 'near', line: 'Close to what you do now. Your performance dips while you learn it.', perf: p.nearPerf, restart: false, down: false }
  const lv = job ? careerById(job.careerId).levels[job.level] : null
  const under = job ? below(job) : -1
  const fall = !!job && years >= p.late && under >= 0 && !lv?.special && !lv?.summit && !careerById(job.careerId).selfEmployed && !careerById(job.careerId).contract
  if (fall) return { kind: 'step', line: `After ${years} years, this costs you a level. You go back to ${inline(jobTitle(life, job!.careerId, under, job!.specialty, 0, job!.employer))} and work your way up again.`, perf: p.perf, restart: true, down: true }
  return { kind: 'late', line: 'Your years toward the next promotion start over, and your performance drops while you learn it.', perf: p.perf, restart: true, down: false }
}
/** What your pay becomes on the day you switch. */
export function payAfter(life: Life, t: Track, move = moveCost(life, t)): number {
  const job = life.career.job!
  if (t.fellow && !trackYears(life, t.id)) return TRACKING.fellow.pay
  const ratio = trackPay(life, t) / trackPay(life, trackOf(life))
  // Same pay means the very same number, not one rounded a few dollars away
  if (!move.down) return Math.abs(ratio - 1) < 0.005 ? job.pay : round(job.pay * ratio, 50)
  const range = payBand({ ...life, career: { ...life.career, track: t.id } }, job.careerId, below(job), life.city, job.specialty, job.employer)
  return round(Math.min(job.pay * ratio, band(range, 0.75)), 50)
}

export function pickTrack(life: Life, id: string | null, free = false): string | null {
  const job = life.career.job
  if (!job) return 'You need a job first.'
  if (life.career.training) return 'Finish the fellowship you are in first.'
  const now = trackOf(life)
  if (!id) {
    if (!now) return 'You have not picked one.'
    if (now.title) return 'You can\'t untrain. You can pick another field.'
    const pay = round(job.pay / trackPay(life, now), 50)
    life.career.track = null
    repay(life, pay)
    say(life, 'choice', `You stopped specializing in ${inline(now.name)} and went back to a bit of everything.`)
    return null
  }
  const t = tracksFor(life).find(x => x.id === id)
  if (!t) return 'That does not fit the job you have.'
  if (now?.id === id) return 'That is already what you do.'
  const s = trackStanding(life, t)
  if (!free && s.status !== 'ready') return `Not yet. ${missingLine(s)}.`
  const move: Move = free ? { kind: 'easy', line: '', perf: 0, restart: false, down: false } : moveCost(life, t)
  life.memory.flags[`track_${t.family}`] = life.turn
  const pay = payAfter(life, t, move)
  life.career.perf = clamp(life.career.perf + move.perf, 0, 100)
  if (t.fellow && !trackYears(life, t.id)) {
    life.career.training = { track: t.id, left: t.fellow, pay: job.pay }
    job.pay = TRACKING.fellow.pay
    say(life, 'choice', `You signed up for ${t.fellow === 1 ? 'a year' : `${t.fellow} years`} of extra training in ${inline(t.name)}, at ${money(TRACKING.fellow.pay)} a year.`)
    return null
  }
  if (move.down) job.level = below(job)
  if (move.restart) {
    job.yearsAtLevel = 0
    delete life.memory.flags.ready_promo
  }
  life.career.track = t.id
  repay(life, pay)
  job.title = jobTitle(life, job.careerId, job.level, job.specialty)
  life.career.peakPay = Math.max(life.career.peakPay, pay)
  say(life, 'work', now ? `You moved from ${inline(now.name)} to ${inline(t.name)}${move.down ? `, and went back to ${inline(job.title)} to do it` : ''}.` : `You picked ${inline(t.name)}.`)
  if (move.down) meetCrew(life, job.level, true)
  return null
}

/** Ends a year of extra training. Returns what you were paid, or null when you are not in training. */
export function fellowYear(life: Life): number | null {
  const { training, job } = life.career
  if (!training || !job) return null
  const t = trackById(training.track)
  const paid = job.pay
  training.left--
  if (training.left > 0) return paid
  life.career.training = null
  life.career.track = t.id
  life.career.trackYears[t.id] = Math.max(1, trackYears(life, t.id))
  job.title = jobTitle(life, job.careerId, job.level, job.specialty)
  job.pay = round(Math.max(training.pay * trackPay(life, t), band(payBand(life, job.careerId, job.level, life.city, job.specialty), 0.2)), 250)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
  tell(life, 1, 'good', `You finished your fellowship and became ${/^[aeiou]/i.test(t.title!) ? 'an' : 'a'} ${inline(t.title!)}. Your pay is ${money(job.pay)} now.`)
  big(life, { kind: 'license', head: t.title!, sub: `${t.fellow} more year${t.fellow === 1 ? '' : 's'} of training, done` })
  win(life, `Trained as ${/^[aeiou]/i.test(t.title!) ? 'an' : 'a'} ${inline(t.title!)}`, 70)
  bump(life, 'reputation', 4)
  return paid
}

/** One more year in a specialty: experience, the pay that comes with it, and what it does to you. */
export function trackCount(life: Life) {
  const { career } = life
  const job = career.job
  const t = trackOf(life)
  if (!job || career.training) return
  if (t) {
    const before = trackPay(life, t)
    career.trackYears[t.id] = trackYears(life, t.id) + 1
    repay(life, job.pay * (trackPay(life, t) / before))
    career.peakPay = Math.max(career.peakPay, job.pay)
    life.tally.impact += t.impact ?? 0
    if (t.joy) bump(life, 'happiness', t.joy * 0.4)
    if (t.rel && life.love.together) for (const p of life.people) if (['partner', 'fiance', 'spouse'].includes(p.role)) p.rel = clamp(p.rel + t.rel, 0, 100)
    if (t.danger && stream(life, 'hurt').chance(t.danger)) {
      tell(life, 2, 'bad', t.hurt!)
      bump(life, 'health', -15)
      bump(life, 'stress', 8)
      bump(life, 'happiness', -6)
    }
  }
}
/** Nobody asks more than twice. After that it waits under My Job. */
export function offerTracks(life: Life) {
  const family = familyFor(life)
  const job = life.career.job
  if (!family || !job || trackOf(life) || life.pending.some(p => p.kind === 'track') || careerById(job.careerId).selfEmployed) return
  const flags = life.memory.flags
  const [last, times] = [flags[`track_${family.id}`], flags[`track_n_${family.id}`] ?? 0]
  if (times >= 2 || (last !== undefined && life.turn - last < 4)) return
  const list = tracksFor(life).filter(t => trackStanding(life, t).status === 'ready')
  if (list.length < Math.min(2, tracksFor(life).length)) return
  flags[`track_${family.id}`] = life.turn
  flags[`track_n_${family.id}`] = times + 1
  // Six fit on a phone. The rest are one tap away
  const show = stream(life, 'tracks').shuffle(list).slice(0, 6)
  const options: PendingOption[] = show.map(t => ({ id: t.id, label: t.name, detail: `${trackWords(t)}. ${t.blurb}` }))
  options.push({ id: 'none', label: family.id === 'medicine' ? 'No more training' : 'Stay general for now', detail: 'You can pick one any time under My Job' })
  life.pending.push({ id: uid(life, 'p'), kind: 'track', title: family.ask, text: family.text.replace('{boss}', job.boss.split(' ')[0]), options })
}
/** Pay and hours in a few words. */
export function trackWords(t: Track): string {
  const pay = Math.round((t.pay - 1 + (t.boost?.pay ?? 0)) * 100)
  const out = [pay > 0 ? `${pay}% more pay` : pay < 0 ? `${-pay}% less pay` : 'Same pay']
  if (t.fellow) out.unshift(`${t.fellow} more year${t.fellow === 1 ? '' : 's'} of training`)
  if (Math.abs(t.hours) >= 2) out.push(`${Math.abs(t.hours)} ${t.hours > 0 ? 'more' : 'fewer'} hours a week`)
  if (Math.abs(t.stress) >= 4) out.push(t.stress > 0 ? 'more stress' : 'less stress')
  return out.join(', ')
}

// ---- Exits ----
export interface Exit { track: Track; career: string; level: number; years: number; why: string; standing: Standing }
/** Years in a specialty can open a door that years in the field alone do not. What the law asks for still counts. */
export function exitStanding(life: Life, t: Track, x: Track['exits'][number]): Standing {
  const def = careerById(x.to)
  const entry = def.entries.filter(e => e.level === x.level)[0] ?? def.entries[0]
  const { license, cash, age, clean, credit } = entry.when
  const next = def.levels[x.level].needs?.license
  const own = condNeeds(life, JSON.parse(JSON.stringify({ license: license ?? next, cash, age, clean, credit, perf: x.perf ? [x.perf, null] : undefined })))
  return judge([atLeast(`Years in ${inline(t.name)}`, x.years, trackYears(life, t.id), 0, whole), ...own])
}
export const exits = (life: Life, t: Track): Exit[] => t.exits.map(x => ({ track: t, career: x.to, level: x.level, years: x.years, why: x.why, standing: exitStanding(life, t, x) }))
/** The same doors, seen from the other side. Only the ones you have started walking toward. */
export const exitsInto = (life: Life, careerId: string, level?: number) => Object.keys(life.career.trackYears).flatMap(id => trackById(id).exits.filter(x => x.to === careerId && (level === undefined || x.level === level)).map(x => ({ level: x.level, standing: exitStanding(life, trackById(id), x) })))

// ---- Tax, audit and advisory ----
export interface Line { careerId: string; level: number; pay: number; down: boolean; standing: Standing; line: string }
/** The other sides of the same firm. Easy early, or when what you do carries over. */
export function lineMoves(life: Life): Line[] {
  const job = life.career.job
  const lines = TRACKING.families.find(f => f.lines?.includes(job?.careerId ?? ''))?.lines
  if (!job || !lines || careerById(job.careerId).levels[job.level].special) return []
  const here = careerById(job.careerId)
  const years = life.career.exp[here.group] ?? 0
  return lines.filter(id => id !== job.careerId).map(careerId => {
    const def = careerById(careerId)
    const carries = !!trackOf(life, careerId)
    const early = years <= TRACKING.pivot.easy + 1
    const level = Math.max(0, Math.min(job.level - (early || carries ? 0 : 1), plainTop(def) - 1))
    const target = payBand(life, careerId, level, life.city)
    const pay = round(band(target, clamp(bandPosition(payBand(life, job.careerId, job.level, life.city), job.pay), 0.15, 0.85)), 50)
    const standing = judge([atLeast('Years at this job', 1, job.years, 0, whole), ...condNeeds(life, def.levels[level].needs ?? {})])
    return { careerId, level, pay, down: level < job.level, standing, line: carries ? `${trackOf(life)!.name} works on both sides, so you keep your level.` : early ? 'You are new enough that moving is free.' : level < job.level ? `You go back to ${inline(def.levels[level].title)} and learn the other side.` : 'You keep your level.' }
  })
}
export function switchLine(life: Life, careerId: string): string | null {
  const job = life.career.job
  const to = lineMoves(life).find(l => l.careerId === careerId)
  if (!job || !to) return 'That is not a move this job has.'
  if (life.memory.flags.switched === life.turn) return 'You already moved once this year.'
  if (to.standing.status !== 'ready') return `Not yet. ${missingLine(to.standing)}.`
  const from = careerById(job.careerId).name
  life.memory.flags.switched = life.turn
  Object.assign(job, { careerId, level: to.level, pay: to.pay, yearsAtLevel: 0 })
  delete job.seat
  if (!trackOf(life)) life.career.track = null
  job.title = jobTitle(life, careerId, to.level)
  life.career.perf = clamp(life.career.perf + TRACKING.pivot.nearPerf, 0, 100)
  delete life.memory.flags.ready_promo
  say(life, 'work', `You moved from ${inline(from)} to ${inline(careerById(careerId).name)} at ${job.employer}, as ${/^[aeiou]/i.test(job.title) ? 'an' : 'a'} ${inline(job.title)}.`)
  meetCrew(life, to.level, true)
  return null
}
/** A specialty follows you to a new job only if the new job uses it. */
export const keepTrack = (life: Life, o: Pick<Opening, 'careerId' | 'specialty'>) => {
  life.career.training = null
  const t = life.career.track ? trackById(life.career.track) : null
  if (t && !covers(t, o.careerId, o.specialty)) life.career.track = null
}
