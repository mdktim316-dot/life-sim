// Playing for a living: draft night, contracts, seasons, the money, and the day it ends. pros.json holds the numbers.
import { NAMES, PROS, SPORTS, careerById, sportPos, type Focus } from '../data'
import type { Deal, Fx, League, Life, Pro, TeamRole, TeamWork, PendingOption } from '../types'
import { big, bump, clamp, fresh, lerp, money, news, regret, round, say, sum, tell, uid, win } from '../util'
import { hash, Rng, stream } from '../rng'
import { atLeast, judge, must, whole, type Need, type Standing } from '../req'
import { endJob, makeOpening, takeJob, type WorkYear } from './career'
import { LEAGUE, draftAge, grown, leagueOf, leaveTeam, pickFor, roleAt, roleFor, roleName, roundOf, skillOf, statLine, stockOf, talentOf } from './sport'
import { enroll, finishSchool } from './school'
import { federalTax, stateOf, stateTax } from './taxes'
import { entryStanding } from '../standing'

const P = PROS
export const rulesOf = (league: League) => P.leagues[league]
export const proOf = (life: Life): Pro | null => life.sport.pro
/** On a payroll for playing, wherever that is. */
export const playing = (life: Life) => !!life.career.job && !!careerById(life.career.job.careerId).anywhere
/** Turned pro and not done yet, with a team or waiting on one. */
export const active = (life: Life) => !!life.sport.pro && life.sport.pro.at !== 'done'
const curve = (list: number[][], x: number) => {
  if (x <= list[0][0]) return list[0][1]
  for (let i = 1; i < list.length; i++) if (x <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (x - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))
  return list[list.length - 1][1]
}
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')
export const placeOf = (pro: Pro) => (pro.at === 'abroad' ? pro.team : `the ${pro.team}`)
export const spendOf = (id: Pro['spend']) => P.spend.list.find(s => s.id === id)!
export const agentOf = (id: Pro['agent']) => P.agents.find(a => a.id === id)!
export const focusOf = (ids: string[]): Focus[] => P.focus.list.filter(f => ids.includes(f.id))

// ---- Getting in ----
/** What it takes to put your name in. Old enough, and playing college ball now or a year ago. */
export function draftStanding(life: Life): Standing {
  const last = life.sport.seasons.at(-1)
  const sport = life.sport.team?.sport ?? last?.sport ?? 'basketball'
  const league = leagueOf(life, sport)
  const college = last?.at === 'college' && last.age >= life.age - 1
  return judge([
    must('Age', life.age >= draftAge(league), String(life.age), SPORTS.draft[league].rule, `${draftAge(league)} or older`),
    must('A college season', college, college ? 'Yes' : 'Not in the last year', 'Play at a four-year school first.', 'This year or last'),
  ])
}
export const canDraft = (life: Life) => !life.sport.pro && draftStanding(life).status === 'ready'
/** What a team would take you with today, for the page and for draft night. */
export function projection(life: Life): { league: League; pick: number | null; stock: number } {
  const league = leagueOf(life, life.sport.team?.sport ?? life.sport.seasons.at(-1)?.sport ?? 'basketball')
  const stock = stockOf(life)
  return { league, pick: pickFor(league, stock), stock }
}
export interface DraftPick { pick: number; team: string; pos: string; school: string }
export interface DraftNight { league: League; proj: number | null; pick: number | null; round: number; team: string; total: number; first: number; safe: number; years: number; wait: DraftPick[]; lines: string[] }

/** Your name goes in, school ends, and the night gets played out in one card. */
export function enterDraft(life: Life): string | null {
  if (life.sport.pro) return 'You already turned pro.'
  if (life.pending.length) return 'Make the decision in front of you first.'
  const s = draftStanding(life)
  if (s.status !== 'ready') return `You can't enter yet. ${s.needs.filter(n => !n.ok).map(n => `${n.label}: ${n.need}, and you have ${n.have}`).join('. ')}.`
  const rng = stream(life, 'draft')
  const from = life.sport.team ?? life.sport.seasons.at(-1)!
  const { league, pick: proj, stock } = projection(life)
  const rules = rulesOf(league)
  const landed = pickFor(league, clamp(stock + rng.normal(0, 0.7), 0, 100))
  const last = rules.per * rules.rounds
  const pick = landed === null ? null : clamp(landed, 1, last)
  const order = [...P.teams[league]].sort((a, b) => power(life, league, a, life.turn) - power(life, league, b, life.turn))
  const team = pick === null ? '' : order[(pick - 1) % rules.per]
  const deal = pick === null ? null : rookieDeal(league, pick)
  // Who went before you: schools and spots, never a real player
  const colleges = rng.shuffle(SPORTS.colleges.list.filter(c => (from.sport === 'football' ? c.football : life.pronoun === 'she' ? c.women : c.men) as number > 0 && (from.sport === 'football' ? c.football : life.pronoun === 'she' ? c.women : c.men) as number < 3)).map(c => c.name)
  const stop = pick ?? last
  const shown = [...new Set([1, 2, 3, Math.round(stop * 0.35), Math.round(stop * 0.6), Math.round(stop * 0.85), stop - 2, stop - 1])].filter(n => n >= 1 && (pick === null ? n <= last : n < pick)).sort((a, b) => a - b).slice(-6)
  const spots = SPORTS.sports[from.sport].positions.filter(p => p.id !== 'K')
  const wait = shown.map((n, i) => ({ pick: n, team: order[(n - 1) % rules.per], pos: rng.pick(spots).name.toLowerCase(), school: colleges[i % colleges.length] }))
  const name = 'name' in from ? from.name : from.team
  const left = !!life.edu.current && life.edu.current.level === 'bachelor'
  leaveTeam(life)
  if (left) finishSchool(life)
  life.pending = life.pending.filter(p => p.kind !== 'graduate')
  life.sport.pro = {
    league, sport: from.sport, pos: from.pos, at: 'free', team: '', role: 'bench', deal: null, since: life.age, pick, seasons: 0, here: 0, idle: 0,
    agent: 'small', focus: [], tough: false, winter: false, asked: false, chem: P.chem.rest, wear: 0, fans: Math.round(from.role === 'star' ? 22 : from.role === 'captain' ? 14 : 8),
    spend: 'steady', habit: 0, kin: 0, who: 'none', held: 0, lent: null, earned: 0, ads: 0, points: 0, rings: 0, mvps: 0, stars: 0, hall: 'open', left: null,
  }
  life.sport.extras = []
  tell(life, 2, 'choice', left ? `You left ${name} with ${life.edu.credits} credits and entered the ${LEAGUE[league]} draft.` : `You entered the ${LEAGUE[league]} draft.`)
  const night: DraftNight = { league, proj, pick, round: pick === null ? 0 : roundOf(league, pick), team, total: deal ? sum(deal.pays) : 0, first: deal?.pays[0] ?? 0, safe: deal?.safe ?? 0, years: deal?.pays.length ?? 0, wait, lines: rng.shuffle(P.lines.wait).slice(0, 3) }
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'draft', title: `${LEAGUE[league]} draft night`,
    text: pick === null ? P.lines.undrafted : put(P.lines.drafted, { team, round: String(night.round), pick: String(pick) }),
    options: pick === null ? [] : [{ id: 'sign', label: `Join the ${team}`, detail: `${deal!.pays.length} years, ${money(night.total)}` }],
    data: { night: night as unknown as Record<string, unknown> },
  })
  if (pick === null) {
    life.pending[0].options = calls(life)
    if (!bids(life).length) life.pending[0].text = P.lines.silent
  }
  return null
}

// ---- Contracts ----
/** The least a team can pay you, by seasons on a roster. */
export const minPay = (league: League, seasons: number) => { const l = rulesOf(league).min; return l[Math.min(seasons, l.length - 1)] }
export function rookieDeal(league: League, pick: number): Deal {
  const r = rulesOf(league).rookie
  const base = curve(r.picks, pick)
  // The league minimum goes up with every season, and a late pick rides it
  const floor = (pays: number[]) => pays.map((n, i) => Math.max(n, minPay(league, i)))
  if (r.bonus) {
    // Football pays a signing bonus up front, then a salary that grows
    const total = round(base, 1000)
    const bonus = round(total * curve(r.bonus, pick), 1000)
    const start = minPay(league, 0)
    const rest = Math.max(0, total - bonus - start)
    const pays = [bonus + start, round(rest * 0.27, 1000), round(rest * 0.33, 1000)]
    return { kind: 'rookie', pays: floor([...pays, total - sum(pays)]), n: 0, safe: pick <= r.safeTo! ? total : bonus }
  }
  const pays = floor(r.steps!.slice(0, r.years).map(k => round(base * k, 100)))
  const second = pick > rulesOf(league).per
  return { kind: 'rookie', pays: second ? pays.slice(0, 3) : pays, n: 0, safe: sum(pays.slice(0, second ? 1 : r.safeYears!)) }
}
/** What a year of you is worth on the open market. */
export function worth(life: Life, skill = proSkill(life)): number {
  const pro = life.sport.pro!
  const rules = rulesOf(pro.league)
  const t = curve(rules.market, skill)
  const top = rules.star ? rules.star[pro.pos] : rules.cap! * rules.max![pro.seasons >= 10 ? 2 : pro.seasons >= 7 ? 1 : 0]
  return round(Math.max(minPay(pro.league, pro.seasons), top * t), 1000)
}
export const proSkill = (life: Life) => skillOf(life, life.sport.pro!.sport)
export const payNow = (pro: Pro) => pro.deal?.pays[Math.min(pro.deal.n, pro.deal.pays.length - 1)] ?? 0
export const yearsLeftOn = (pro: Pro) => (pro.deal ? Math.max(0, pro.deal.pays.length - pro.deal.n) : 0)
export const feeOf = (pro: Pro) => (pro.agent === 'self' || !pro.deal || !['rookie', 'min', 'market', 'abroad'].includes(pro.deal.kind) ? 0 : rulesOf(pro.league).fee[pro.agent] * (pro.deal.kind === 'min' ? 0.5 : 1))

export interface Bid { id: string; kind: Deal['kind']; at: Pro['at']; team: string; years: number; pays: number[]; safe: number; why: string; odds?: number }
/** Everybody who would sign you right now, worked out from the seed and the year so looking twice changes nothing. */
export function bids(life: Life): Bid[] {
  const pro = life.sport.pro!
  const rules = rulesOf(pro.league)
  const rng = new Rng(hash(`bids|${life.seed}|${life.turn}|${pro.league}`))
  const skill = proSkill(life)
  const teams = P.teams[pro.league]
  const out: Bid[] = []
  const camp = judge([atLeast('Skill', rules.bar, skill, 3, whole)])
  if (skill >= rules.bar) {
    const value = worth(life, skill)
    const least = minPay(pro.league, pro.seasons)
    const older = life.age >= (pro.pos === 'QB' ? 37 : pro.pos === 'K' ? 40 : 33)
    const long = value <= least * 1.5 ? 1 : older ? 1 : life.age >= 30 ? 2 : pro.league === 'wnba' ? 3 : 4
    const others = rng.shuffle(teams.filter(t => t !== pro.team))
    const best = [...others.slice(0, 9)].sort((a, b) => power(life, pro.league, b, life.turn + 1) - power(life, pro.league, a, life.turn + 1))
    const make = (team: string, k: number, why: string, years = long): Bid => {
      const cap = rules.cap ? rules.cap * rules.max![pro.seasons >= 10 ? 2 : pro.seasons >= 7 ? 1 : 0] : Infinity
      const base = round(clamp(value * k * agentOf(pro.agent).deal, least, cap), 1000)
      const total = base * years
      // Football money comes early. Basketball raises come every year
      const pays = rules.cut && years > 1 ? Array.from({ length: years }, (_, i) => round(total * [[1], [0.55, 0.45], [0.42, 0.29, 0.29], [0.37, 0.23, 0.2, 0.2]][years - 1][i], 1000)) : Array.from({ length: years }, (_, i) => round(base * (1 + 0.05 * i), 1000))
      const rich = value > least * 1.5
      return { id: `t${out.length}`, kind: rich ? 'market' : 'min', at: 'team', team, years, pays, safe: round(sum(pays) * (rich ? rules.safe : rules.cut ? 0.1 : 1), 1000), why }
    }
    if (pro.team && pro.at === 'team' && teams.includes(pro.team)) out.push(make(pro.team, 1, 'You know everybody in the building'))
    if (value > least * 1.5) out.push(make(best.at(-1)!, 1.1, 'The most money', long))
    out.push(make(best[0], value > least * 1.5 ? 0.87 : 1, 'The best shot at a title', Math.min(long, 2)))
    return out
  }
  if (camp.status === 'close') out.push({ id: 'camp', kind: 'min', at: 'team', team: rng.pick(teams), years: 1, pays: [minPay(pro.league, pro.seasons)], safe: 0, why: `A camp invite. You need ${rules.bar} and you have ${Math.round(skill)}`, odds: camp.odds })
  const farm = rng.pick(teams)
  if (rules.twoWay && skill >= rules.twoWay.bar && pro.seasons < 4) out.push({ id: 'two', kind: 'twoWay', at: 'farm', team: farm, years: 1, pays: [rules.twoWay.pay], safe: 0, why: `A two-way deal: the G League most nights, the ${LEAGUE[pro.league]} on some` })
  else if (skill >= rules.farmBar && (pro.league !== 'nba' ? pro.seasons < 6 : true)) out.push({ id: 'farm', kind: 'farm', at: 'farm', team: farm, years: 1, pays: [rules.farmPay], safe: 0, why: `${rules.farm}. You practice, and wait for a call` })
  if (pro.sport === 'basketball' && skill >= P.overseas.bar) {
    const place = rng.pick(P.overseas.places)
    out.push({ id: 'abroad', kind: 'abroad', at: 'abroad', team: place, years: 1, pays: [round(curve(pro.league === 'wnba' ? P.overseas.women : P.overseas.men, skill), 1000)], safe: 0, why: 'A season overseas, with an apartment and a car' })
  }
  return out
}
const bidOption = (life: Life, b: Bid) => {
  const pro = life.sport.pro!
  const role = roleName(roleFor(life, proSkill(life), rulesOf(pro.league).bars)).toLowerCase()
  const each = b.years > 1 ? `${b.years} years, ${money(sum(b.pays) / b.years)} a year` : `${b.years} year, ${money(b.pays[0])}`
  const more = b.at !== 'team' ? '' : `. ${b.safe >= sum(b.pays) ? 'All of it guaranteed' : b.safe > 0 ? `${money(b.safe)} guaranteed` : 'Nothing guaranteed'}. They went ${recordOf(life, pro.league, b.team)}. Your role: ${role}`
  return { id: b.id, label: b.odds ? `${b.team} camp, ${Math.round(b.odds * 100)}%` : b.team, detail: `${b.why}. ${each}${more}.` }
}
const recordOf = (life: Life, league: League, team: string) => { const g = rulesOf(league).games; const w = clamp(Math.round(g * (0.5 + (power(life, league, team, life.turn) - 50) * P.season.swing)), 0, g); return `${w}-${g - w}` }

/** Everything open to you today: whoever called, another year of waiting by the phone, or stopping. */
function calls(life: Life): PendingOption[] {
  const list = bids(life)
  const pro = life.sport.pro!
  return [...list.map(b => bidOption(life, b)), ...(pro.idle < 2 && !list.some(b => b.at === 'team' && !b.odds) ? [{ id: 'wait', label: 'Train and wait for a call', detail: 'No pay this year' }] : []), { id: 'quit', label: 'Stop playing', detail: pro.seasons ? `${pro.seasons} seasons, and you walk out on your own` : 'Go find something else to be good at' }]
}
function marketCard(life: Life, why: string) {
  const list = bids(life)
  life.pending.push({
    id: uid(life, 'p'), kind: 'market', title: list.some(b => b.at === 'team' && !b.odds) ? 'You are a free agent' : 'No roster spot yet', text: why, options: calls(life),
  })
}
/** Sign on the line: draft night and free agency both end here. */
export function resolveMarket(life: Life, option: string, night?: DraftNight) {
  const pro = life.sport.pro!
  if (option === 'quit') return hangUp(life, 'You stopped looking for a team')
  if (option === 'wait') {
    pro.at = 'free'
    pro.deal = null
    pro.idle++
    if (playing(life)) endJob(life, 'Waiting on a team')
    return say(life, 'choice', 'You kept training and waited for somebody to call.')
  }
  if (option === 'sign' && night) {
    join(life, { id: 'sign', kind: 'rookie', at: 'team', team: night.team, years: night.years, pays: rookieDeal(pro.league, pro.pick!).pays, safe: rookieDeal(pro.league, pro.pick!).safe, why: '' })
    tell(life, 1, 'good', put(P.lines.drafted, { team: night.team, round: String(night.round), pick: String(night.pick) }))
    big(life, { kind: 'job', head: night.team, sub: `Round ${night.round}, pick ${night.pick}` })
    win(life, `Drafted by the ${night.team}, pick ${night.pick}`, 85)
    bump(life, 'happiness', 14)
    bump(life, 'reputation', 8)
    return
  }
  const b = bids(life).find(x => x.id === option)
  if (!b) return
  if (b.odds && !stream(life, 'camp').chance(b.odds)) {
    const next = bids(life).find(x => x.at !== 'team')
    say(life, 'bad', `You were cut on the last day of camp with the ${b.team}.`)
    if (!next) return resolveMarket(life, 'wait')
    return resolveMarket(life, next.id)
  }
  const stayed = b.team === pro.team && pro.at === 'team'
  const first = pro.seasons === 0 && b.at === 'team'
  join(life, b)
  if (b.at === 'abroad') return say(life, 'choice', `${put(P.lines.overseas, { place: b.team })} It pays ${money(b.pays[0])}.`)
  if (b.at === 'farm') return say(life, 'choice', put(P.lines.farm[pro.league], { team: b.team }))
  if (first) {
    tell(life, 1, 'good', put(P.lines.camp, { team: b.team }))
    big(life, { kind: 'job', head: b.team, sub: 'You made the roster' })
    win(life, `Made the ${b.team} without being drafted`, 80)
    bump(life, 'happiness', 12)
    return
  }
  tell(life, 2, 'good', `You ${stayed ? 'stayed with' : 'signed with'} the ${b.team}: ${b.years === 1 ? 'one year' : `${b.years} years`}, ${money(sum(b.pays))}.`)
  if (sum(b.pays) > 2e7) win(life, `Signed for ${money(sum(b.pays))} with the ${b.team}`, 80)
  bump(life, 'happiness', b.kind === 'market' ? 6 : 2)
}
/** The job everybody else in the game sees: a title, an employer and this year's pay. */
function join(life: Life, b: Bid) {
  const pro = life.sport.pro!
  if (b.team !== pro.team) {
    pro.here = 0
    pro.chem = P.chem.rest
  }
  Object.assign(pro, { at: b.at, team: b.team, idle: 0, deal: { kind: b.kind, pays: b.pays, n: 0, safe: b.safe }, asked: false })
  pro.role = b.at === 'team' ? roleFor(life, proSkill(life), rulesOf(pro.league).bars) : 'starter'
  const careerId = `pro_${pro.sport}`
  const employer = b.at === 'abroad' ? `a team in ${b.team}` : `the ${b.team}`
  if (!playing(life)) {
    const o = { id: '', careerId, level: 0, title: '', employer, pool: 'self', pay: b.pays[0], city: life.city, stressShift: 0, specialty: null }
    takeJob(life, o as never, true)
  }
  life.career.effort = life.sport.work === 'hard' ? 'high' : life.sport.work === 'coast' ? 'low' : 'mid'
  suit(life, employer)
}
/** Keeps the job in step with the player. */
function suit(life: Life, employer = life.career.job!.employer) {
  const pro = life.sport.pro!
  const job = life.career.job!
  const pos = sportPos(pro.sport, pro.pos).name
  const level = pro.at === 'team' ? roleAt(pro.role) + 1 : 0
  if (level !== job.level) job.yearsAtLevel = 0
  Object.assign(job, { level, employer, pay: payNow(pro), title: proTitle(pro) })
  life.career.perf = clamp({ bench: 45, rotation: 56, starter: 68, captain: 78, star: 92 }[pro.role] - (pro.at === 'team' ? 0 : 8), 0, 100)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
  return pos
}
export function proTitle(pro: Pro): string {
  const pos = sportPos(pro.sport, pro.pos).name
  const low = pos.toLowerCase()
  if (pro.at === 'abroad') return `${pos}, overseas`
  if (pro.at === 'farm') return pro.deal?.kind === 'twoWay' ? `${pos}, two-way deal` : `${pos}, ${rulesOf(pro.league).farm}`
  return pro.role === 'bench' ? `Backup ${low}` : pro.role === 'rotation' ? pos : pro.role === 'starter' ? `Starting ${low}` : pro.role === 'captain' ? `${pos} and captain` : `Star ${low}`
}

// ---- A year of work ----
/** How good a team is in a given year. It drifts, so nobody is good forever. */
export function power(life: Life, league: League, team: string, turn: number): number {
  const era = Math.floor(turn / 4)
  const at = (e: number) => new Rng(hash(`power|${life.seed}|${league}|${team}|${e}`)).normal(50, 8)
  return lerp(at(era), at(era + 1), (turn % 4) / 4) + new Rng(hash(`year|${life.seed}|${team}|${turn}`)).normal(0, 3)
}
export interface ProPlan { work?: TeamWork; focus?: string[]; age?: number; wear?: number }
const workOf = (id: TeamWork) => SPORTS.work.find(w => w.id === id)!
/** The last age before your body starts to charge you for it. */
export const primeOf = (life: Life, wear = life.sport.pro!.wear) => P.prime[life.sport.pro!.pos][0] - Math.floor(wear / P.prime.wear)
export function slipOf(life: Life, age: number, wear = life.sport.pro!.wear): number {
  const y = Math.max(0, age - primeOf(life, wear))
  return y * P.prime[life.sport.pro!.pos][1] + (P.prime.grow * y * (y - 1)) / 2
}
export function proCeiling(life: Life, over: ProPlan = {}): number {
  const { sport } = life
  const work = over.work ?? sport.work
  const raw = workOf(work).base + (work === 'hard' ? Math.max(0, P.work.grind.under - talentOf(life)) * P.work.grind.each : 0) + talentOf(life) * SPORTS.talentPull + Math.max(0, talentOf(life) - 50) * P.work.gift + P.work.gym + sum(focusOf(over.focus ?? sport.pro!.focus).map(f => f.skill ?? 0))
  return clamp(raw * (1 - (Math.max(0, SPORTS.sick - life.stats.health) / SPORTS.sick) * SPORTS.sickPull), 0, 99)
}
export function proNext(life: Life, over: ProPlan = {}, from = proSkill(life)): number {
  const age = over.age ?? life.age + 1
  const goal = proCeiling(life, over) * grown(age) - slipOf(life, age, over.wear)
  return clamp(from + (goal - from) * (goal > from ? SPORTS.pace : P.prime.fall), 0, 99)
}
export function wearOf(life: Life, over: ProPlan = {}): number {
  const pro = life.sport.pro!
  return P.work.wear[over.work ?? life.sport.work] + sum(focusOf(over.focus ?? pro.focus).map(f => f.wear ?? 0)) + (pro.winter && pro.league === 'wnba' ? rulesOf('wnba').winter!.wear : 0)
}
export function proHurt(life: Life, over: ProPlan = {}): number {
  const pro = life.sport.pro!
  return clamp(rulesOf(pro.league).hurt * workOf(over.work ?? life.sport.work).hurt * focusOf(over.focus ?? pro.focus).reduce((a, f) => a * (f.hurt ?? 1), 1) * (1 + (60 - life.stats.health) * SPORTS.hurt.health) * (1 + pro.wear / 150) * (pro.pos === 'K' ? 0.3 : pro.pos === 'QB' ? 0.75 : 1), 0.02, 0.5)
}
/** What it takes to move up a spot on this team. */
export function proStep(life: Life): { role: TeamRole; needs: Need[] } | null {
  const pro = life.sport.pro!
  const bars = rulesOf(pro.league).bars
  if (pro.at !== 'team') return { role: 'bench', needs: [atLeast('Skill for a roster spot', rulesOf(pro.league).bar, proSkill(life), 3, whole, 'Practice harder, and spend the offseason on skill.')] }
  if (pro.role === 'star') return null
  const i = roleAt(pro.role) + 1
  const needs = [atLeast('Skill', bars[i - 1], proSkill(life), 3, whole, 'Practice harder, and spend the offseason on skill.')]
  if (i === 3) needs.push(atLeast('Discipline', SPORTS.captain.discipline, life.stats.discipline, 6, whole))
  return { role: (['bench', 'rotation', 'starter', 'captain', 'star'] as TeamRole[])[i], needs }
}

/** One season for money. Runs in the work slot of the year, the way any other job does. */
export function proYear(life: Life): WorkYear {
  const pro = life.sport.pro!
  const rules = rulesOf(pro.league)
  const rng = stream(life, 'pro')
  const onTeam = pro.at === 'team'
  const focus = focusOf(pro.focus)
  const was = pro.role
  const [starsBefore, first] = [pro.stars, pro.seasons === 0 && onTeam]

  // The offseason, then whatever the season does to your body
  const hurtList = SPORTS.hurt.list
  const hurt = rng.chance(proHurt(life)) ? rng.weighted(hurtList, h => h.odds) : null
  const tough = !!hurt && pro.tough
  const miss = hurt ? hurt.miss * (tough ? 1 - P.hurtPlay.back : 1) : 0
  const before = proSkill(life)
  const trained = proNext(life, { age: life.age }, before)
  life.sport.skill[pro.sport] = clamp(before + (trained - before) * (hurt && trained > before ? 1 - hurt.miss * 0.5 : 1) - (hurt ? hurt.skill * 0.7 : 0) - (tough ? P.hurtPlay.skill : 0), 0, 99)
  const skill = proSkill(life)
  pro.wear = clamp(pro.wear + wearOf(life) + (tough ? P.hurtPlay.wear : 0) + (hurt ? hurt.miss * 4 : 0), 0, 100)
  pro.chem = clamp(pro.chem + (P.chem.rest + 20 - pro.chem) * P.chem.pace * 0.5 + sum(focus.map(f => f.chem ?? 0)), 0, 100)
  for (const f of focus) {
    if (f.stress) bump(life, 'stress', f.stress)
    if (f.happy) bump(life, 'happiness', f.happy)
  }
  bump(life, 'health', (life.stats.health > 80 ? 0.5 : 1.2) - pro.wear * 0.015)
  if (hurt) {
    const games = Math.max(1, Math.round(rules.games * miss))
    say(life, 'bad', tough ? `You got ${hurt.name} and played through it. You missed ${games === 1 ? 'a game' : `${games} games`}.` : miss >= 1 ? `You got ${hurt.name} and missed the whole season.` : `You got ${hurt.name} and missed ${games === 1 ? 'a game' : `${games} games`}.`)
    bump(life, 'health', -hurt.health)
    bump(life, 'happiness', -1 - miss * 6)
    if (hurt.miss >= 0.7) news(life, 'hurtPro', { name: hurt.name })
  }

  // The season
  const play = 1 - miss
  const pos = sportPos(pro.sport, pro.pos).name.toLowerCase()
  let ring = false
  if (onTeam) {
    pro.role = roleFor(life, skill, rules.bars)
    pro.seasons++
    pro.here++
    if (pro.role !== was && !first) say(life, roleAt(pro.role) > roleAt(was) ? 'good' : 'bad', roleAt(pro.role) > roleAt(was) ? (SPORTS.lines.up as Record<string, string>)[pro.role] : (SPORTS.lines.down as Record<string, string>)[pro.role])
    const s = P.season
    const rate = clamp(0.5 + (power(life, pro.league, pro.team, life.turn) - 50) * s.swing + s.you[pro.league] * Math.max(0, roleAt(pro.role) - 1) * play + (pro.chem - P.chem.rest) * P.chem.win + rng.normal(0, s.noise), 0.06, 0.94)
    const wins = clamp(Math.round(rules.games * rate), 0, rules.games)
    const made = rate >= s.in
    ring = made && rng.chance(curve(s.title, rate) * (pro.league === 'wnba' ? s.titleSmall : 1))
    const deep = made && !ring && rng.chance(s.deep)
    const q = clamp((skill - rules.bars[0]) / (rules.bars[3] + 5 - rules.bars[0]) + rng.normal(0, 0.06), 0, 1)
    const share = SPORTS.roles[roleAt(pro.role)].share * play
    const line = play < 0.1 ? '' : pro.role === 'bench' ? `You got into ${Math.max(1, Math.round(rules.games * 0.35 * play))} of ${rules.games} games` : statLine(pro.sport, pro.pos, 0.18 + q * 0.82, rules.games, share, 1)
    const awards = awardsOf(life, skill, rate, play, first, rng)
    life.sport.seasons.push({ age: life.age, at: 'pro', team: pro.team, sport: pro.sport, pos: pro.pos, role: pro.role, line, record: `${wins}-${rules.games - wins}`, awards, ...(ring ? { title: true } : {}) })
    const end = ring ? put(P.lines.ring, { final: rules.final, team: pro.team }) : deep ? fresh(life, rng, rules.deep) : made ? fresh(life, rng, rules.in) : ''
    if (play > 0) tell(life, 3, awards.length || ring ? 'good' : 'info', `${pro.role === 'bench' ? `${line || 'You sat all year'}.` : `${roleName(pro.role)} at ${pos}: ${line}.`} The ${pro.team} went ${wins}-${rules.games - wins}.${ring || !end ? '' : ` ${end}`}${awards.length ? ` ${awards.join(', ')}.` : ''}`)
    if (ring) {
      pro.rings++
      tell(life, 1, 'good', end)
      big(life, { kind: 'milestone', head: rules.ring, sub: `The ${pro.team}, ${wins}-${rules.games - wins}` })
      win(life, `Won ${rules.final} with the ${pro.team}`, 92)
      bump(life, 'happiness', 12)
    }
    const h = P.hallPoints
    pro.points += (pro.role === 'star' ? h.star : pro.role === 'captain' ? h.captain : pro.role === 'starter' ? h.starter : 0) * (play >= 0.5 ? 1 : 0.4) + (awards.includes(rules.best) ? h.best : 0) + (awards.includes(rules.mvp) ? h.mvp : 0) + (ring ? h.ring : 0)
    if (life.age > primeOf(life) + 1 && skill < before - 1.5 && !hurt) say(life, 'info', fresh(life, rng, P.lines.slip))
  } else {
    life.sport.seasons.push({ age: life.age, at: 'pro', team: pro.at === 'abroad' ? pro.team : `${pro.team} ${pro.league === 'nba' ? 'G League' : 'practice'}`, sport: pro.sport, pos: pro.pos, role: 'starter', line: pro.sport === 'basketball' ? statLine(pro.sport, pro.pos, clamp(0.35 + (skill - 62) / 40 + rng.normal(0, 0.06), 0, 1), 40, 0.9 * play, 1) : 'Practice only', record: '', awards: [] })
    say(life, 'info', pro.at === 'abroad' ? `You played the season in ${pro.team}: ${life.sport.seasons.at(-1)!.line}.` : `You spent the season on ${rules.farmWord} with the ${pro.team}.`)
  }

  // Who knows your name, and what they pay for it
  const f = P.fans
  const goal = clamp((onTeam ? f.role[pro.role] : 4) * (pro.sport === 'football' ? (f.pos as Record<string, number>)[pro.pos] ?? 1 : 1), 0, 100)
  pro.fans = clamp(pro.fans + (goal - pro.fans) * f.pace + sum(focus.map(x => x.fans ?? 0)) + (ring ? f.ring : 0) + (pro.stars > starsBefore ? f.award : 0), 0, 100)
  pro.ads = round(rules.ads * (pro.fans / 100) ** 3 * agentOf(pro.agent).ads, 1000)
  const winter = pro.winter && pro.league === 'wnba' && onTeam ? (roleAt(pro.role) >= 2 ? rules.winter!.starter : rules.winter!.other) : 0
  if (winter) bump(life, 'stress', rules.winter!.stress)

  // Payday
  const pay = payNow(pro)
  const fee = pay * feeOf(pro)
  if (pro.deal) pro.deal.safe = Math.max(0, pro.deal.safe - pay)
  pro.earned += pay + pro.ads + winter
  habits(life, pay + pro.ads + winter)
  bump(life, 'happiness', spendOf(pro.spend).happy + SPORTS.roles[roleAt(pro.role)].happy * play * 0.7)
  bump(life, 'reputation', { bench: 0.3, rotation: 0.6, starter: 1, captain: 1.6, star: 2.2 }[pro.role] * (life.stats.reputation > 80 ? 0.4 : 1))
  if (first && pay > 3e6) tell(life, 4, 'money', `Your first check had a comma you had never seen on one: ${money(pay)} for the year, before taxes.`)
  if (pro.ads > 250000) tell(life, 4, 'money', `Companies paid you ${money(pro.ads)} to wear, eat and drive things.`)

  offseason(life, hurt, rng)
  return { salary: Math.max(0, pay - fee), bonus: 0, other: pro.ads + winter }
}
function awardsOf(life: Life, skill: number, rate: number, play: number, first: boolean, rng: Rng): string[] {
  const pro = life.sport.pro!
  const rules = rulesOf(pro.league)
  const a = P.awards
  const out: string[] = []
  if (play < 0.6) return out
  if (pro.role === 'star') {
    pro.stars++
    if (skill >= a.mvp && rate >= a.mvpWin && !['K', 'OL'].includes(pro.pos) && rng.chance(a.mvpOdds)) {
      pro.mvps++
      out.push(rules.mvp)
      win(life, `${rules.mvp} at ${life.age}`, 95)
    }
    out.push(skill >= a.best ? rules.best : rules.allstar)
  }
  if (first && skill >= a.rookie && rng.chance(a.rookieOdds)) out.push(rules.best1)
  return out
}

/** After the last game: contracts end, teams let people go, and bodies give out. */
function offseason(life: Life, hurt: { name: string; miss: number } | null, rng: Rng) {
  const pro = life.sport.pro!
  const rules = rulesOf(pro.league)
  const deal = pro.deal!
  deal.n++
  // Only a long career can end on one play
  if (hurt && hurt.miss >= 0.6 && (pro.seasons >= P.last.years || life.age >= P.last.age) && rng.chance(P.last.odds * 5)) {
    tell(life, 1, 'bad', put(P.lines.ended, { injury: hurt.name.replace(/^an? /, ''), years: String(pro.seasons) }))
    news(life, 'lastGame', { team: pro.team })
    if (deal.safe > 0) owed(life, deal.safe)
    return hangUp(life, 'Hurt', true)
  }
  const next = proNext(life)
  if (pro.at !== 'team') {
    pro.asked = false
    if (deal.n < deal.pays.length) return suit(life)
    return marketCard(life, proSkill(life) >= rules.bar ? `Your year is up, and you are good enough for a roster now: ${Math.round(proSkill(life))}, with ${rules.bar} needed.` : `Your year is up. A roster spot takes a skill of ${rules.bar}, and yours is ${Math.round(proSkill(life))}.`)
  }
  const over = deal.n >= deal.pays.length
  // A first-round pick who starts gets a fifth year, and it is the team's choice
  if (over && deal.kind === 'rookie' && rules.rookie.option && pro.pick && pro.pick <= rules.rookie.option && roleAt(pro.role) >= 2 && deal.pays.length === rules.rookie.years) {
    const pay = round(worth(life) * 0.8, 1000)
    deal.pays.push(pay)
    deal.safe += pay
    say(life, 'money', `The ${pro.team} picked up your fifth-year option for ${money(pay)}.`)
    return suit(life)
  }
  if (over) return marketCard(life, `Your contract with the ${pro.team} is up after ${pro.here} season${pro.here === 1 ? '' : 's'}. ${proSkill(life) >= rules.bar ? 'These teams called.' : `A roster spot takes a skill of ${rules.bar}, and yours is ${Math.round(proSkill(life))}.`}`)
  // Under the bar, or paid like somebody you used to be
  const due = deal.pays[deal.n]
  const under = next < rules.bar && proSkill(life) < rules.bar
  const pricey = rules.cut && due > minPay(pro.league, pro.seasons) * 1.6 && due > worth(life, next) * 2.4 && deal.safe < due * 0.5
  if ((under && (deal.kind !== 'rookie' || deal.n >= 2)) || pricey) {
    tell(life, 2, 'bad', put(fresh(life, rng, P.lines.cut), { team: pro.team }))
    news(life, 'cutPro', { team: pro.team })
    if (deal.safe > 0) owed(life, deal.safe)
    bump(life, 'happiness', -8)
    const [team, at] = [pro.team, pro.at]
    pro.team = ''
    marketCard(life, under ? `The ${team} let you go. A roster spot takes a skill of ${rules.bar}, and yours is ${Math.round(proSkill(life))}.` : `The ${team} let you go to save ${money(due)}. Other teams still want you, for less.`)
    pro.at = at
    return
  }
  // Trades, asked for or not
  const go = rng.chance(pro.asked ? P.trade.asked : P.trade.odds)
  if (go) {
    const to = rng.pick(P.teams[pro.league].filter(t => t !== pro.team))
    pro.team = to
    pro.here = 0
    pro.chem = P.chem.rest
    if (pro.asked) pro.fans = clamp(pro.fans + P.trade.fans, 0, 100)
    tell(life, 2, 'info', put(fresh(life, rng, P.lines.trade), { team: to }))
    news(life, 'traded', { team: to })
    life.career.job!.employer = `the ${to}`
  } else if (pro.asked) say(life, 'info', `The ${pro.team} said no to a trade.`)
  pro.asked = false
  suit(life)
}
function owed(life: Life, amount: number) {
  const net = Math.max(0, amount - federalTax(amount, 'single') - stateTax(amount, stateOf(life.city)))
  life.money.cash += net
  life.sport.pro!.earned += amount
  life.sport.pro!.deal!.safe = 0
  say(life, 'money', `They still owed you ${money(amount)} of guaranteed money. After taxes that was ${money(net)}.`)
}

// ---- The money ----
/** What the good life is heading for at one of these, with what you make now. */
export const habitGoal = (life: Life, spend = life.sport.pro!.spend, came = payNow(life.sport.pro!) + life.sport.pro!.ads) => came * 0.55 * spendOf(spend).share
/** The good life goes up fast and comes down slow. */
function habits(life: Life, came: number) {
  const pro = life.sport.pro!
  const goal = habitGoal(life, pro.spend, came)
  pro.habit = round(goal > pro.habit ? pro.habit + (goal - pro.habit) * P.spend.up : Math.max(goal, pro.habit * (1 - P.spend.drop)), 100)
}
/** What the good life and the people you help cost this year, on top of ordinary bills. */
export const starCost = (life: Life) => (life.sport.pro ? life.sport.pro.habit + life.sport.pro.kin : 0)
/** After the bills: the planner invests, the friend takes a share, and one of those ends badly. */
export function moneyMan(life: Life, came: number) {
  const pro = life.sport.pro
  if (!pro) return
  const m = life.money
  const helper = P.money.list.find(x => x.id === pro.who)!
  const spare = Math.max(0, m.cash - 40000)
  if (pro.who === 'planner') {
    const moved = Math.min(spare, came * 0.5 * helper.invest!)
    m.cash -= moved
    m.brokerage += moved
    m.basis += moved
    m.cash = Math.max(0, m.cash - (m.brokerage + m.cash) * helper.fee!)
  }
  if (pro.who === 'friend') {
    const moved = Math.min(spare, came * 0.5 * helper.take!)
    m.cash -= moved
    pro.held = round((pro.held + moved) * (1 + helper.shows!))
    pro.lent ??= life.turn
    const last = new Rng(hash(`fund|${life.seed}|${pro.lent}`)).int(helper.years![0], helper.years![1])
    if (life.turn - pro.lent >= last && pro.held > 0) {
      const { held } = pro
      pro.held = 0
      pro.lent = null
      pro.who = 'none'
      life.memory.flags.fund_gone = life.turn
      const firm = new Rng(hash(`fundname|${life.seed}`)).pick(NAMES.fictional)
      tell(life, 1, 'bad', `${put(P.lines.fund, { money: money(held) })} It ran through an account at ${firm}, and the account was empty.`)
      news(life, 'fundGone', { amount: money(held) })
      regret(life, `Lost ${money(held)} to a fund with no license behind it`, 80)
      bump(life, 'happiness', -14)
      bump(life, 'stress', 14)
    } else if (moved > 1000) say(life, 'money', put(fresh(life, stream(life, 'fund'), P.lines.friend), { money: money(pro.held) }))
  }
  brokeCheck(life)
}
/** Nothing left and the good life still running: this is what going broke looks like. */
function brokeCheck(life: Life) {
  const pro = life.sport.pro!
  const m = life.money
  if (pro.habit < 15000 || m.cash + m.brokerage > pro.habit * 0.1) return
  pro.habit = round(pro.habit * 0.3, 100)
  pro.spend = 'saver'
  pro.kin = round(pro.kin * 0.3, 100)
  if ('pro_broke' in life.memory.flags) return tell(life, 3, 'bad', put(fresh(life, stream(life, 'broke'), P.lines.brokeAgain), { money: money(pro.habit) }))
  tell(life, 1, 'bad', put(P.lines.broke, { money: money(pro.habit) }))
  life.memory.flags.pro_broke = life.turn
  news(life, 'proBroke')
  regret(life, `Went broke after earning ${money(pro.earned)} playing ${SPORTS.sports[pro.sport].word}`, 90)
  bump(life, 'happiness', -16)
  bump(life, 'stress', 16)
  bump(life, 'reputation', -4)
}
export function setSpend(life: Life, value: Pro['spend']): string | null {
  if (!life.sport.pro) return 'That is for pro athletes.'
  life.sport.pro.spend = value
  return null
}
export function setHelper(life: Life, id: Pro['who']): string | null {
  const pro = life.sport.pro
  if (!pro) return 'That is for pro athletes.'
  if (pro.who === id) return null
  if (id === 'friend' && 'fund_gone' in life.memory.flags) return 'His number is disconnected.'
  if (pro.who === 'friend' && pro.held > 0) {
    // Asking for it back early gets most of it, and costs you the friend
    const back = round(pro.held * 0.7)
    life.money.cash += back
    say(life, 'money', `You asked for your money back. ${money(back)} of the ${money(pro.held)} on the statement showed up, four months late.`)
    pro.held = 0
    pro.lent = null
  }
  pro.who = id
  return null
}
/** Sell the extra house and the boat. It hurts once. */
export function cutBack(life: Life): string | null {
  const pro = life.sport.pro
  if (!pro || pro.habit < 5000) return 'There is nothing big left to cut.'
  if (life.memory.flags.cut_star === life.turn) return 'You already cut back this year.'
  life.memory.flags.cut_star = life.turn
  const was = pro.habit
  pro.habit = round(was * (1 - P.spend.cut), 100)
  pro.spend = 'saver'
  bump(life, 'happiness', P.spend.cutHappy)
  bump(life, 'discipline', 2)
  say(life, 'good', `You sold the second house and most of the cars. The good life costs ${money(pro.habit)} a year now, down from ${money(was)}.`)
  return null
}
export function stopKin(life: Life): string | null {
  const pro = life.sport.pro
  if (!pro || pro.kin < 1) return 'You are not supporting anybody right now.'
  say(life, 'choice', `You told the family the ${money(pro.kin)} a year was ending. It got quiet.`)
  pro.kin = 0
  for (const p of life.people) if (p.alive && ['mother', 'father', 'sibling'].includes(p.role)) p.rel = clamp(p.rel + P.family.no, 0, 100)
  bump(life, 'happiness', -3)
  return null
}

/** What an event does to a pro's life. kin is a share of this year's pay, every year from here. */
export function proFx(life: Life, fx: NonNullable<Fx['pro']>) {
  const pro = life.sport.pro!
  if (fx.kin) pro.kin = fx.kin < 0 ? round(pro.kin * Math.max(0, 1 + fx.kin), 100) : round(pro.kin + Math.max(payNow(pro), pro.kin) * fx.kin, 100)
  if (fx.habit) pro.habit = Math.max(0, round(pro.habit * (1 + fx.habit), 100))
  for (const key of ['fans', 'chem', 'wear'] as const) if (fx[key]) pro[key] = clamp(pro[key] + fx[key]!, 0, 100)
  if (fx.points) pro.points += fx.points
  if (fx.held && pro.held > 0) {
    life.money.cash += pro.held * fx.held
    pro.held = round(pro.held * (1 - fx.held))
  }
  if (fx.who) {
    pro.who = fx.who
    if (fx.who !== 'friend') Object.assign(pro, { held: 0, lent: null })
  }
}

// ---- Settings ----
export function setFocus(life: Life, id: string, on: boolean): string | null {
  const pro = life.sport.pro
  if (!pro || pro.at === 'done') return 'That is for pro athletes.'
  if (!P.focus.list.some(f => f.id === id)) return 'That is not one of the options.'
  if (!on) {
    pro.focus = pro.focus.filter(f => f !== id)
    return null
  }
  if (pro.focus.includes(id)) return null
  if (pro.focus.length >= P.focus.most) return 'There is time for two. Drop one first.'
  pro.focus.push(id)
  return null
}
export function setAgent(life: Life, id: Pro['agent']): string | null {
  if (!active(life)) return 'That is for pro athletes.'
  if (!P.agents.some(a => a.id === id)) return 'That is not one of the options.'
  life.sport.pro!.agent = id
  return null
}
export function askTrade(life: Life): string | null {
  const pro = life.sport.pro
  if (!pro || pro.at !== 'team') return 'You are not on a roster.'
  if (pro.asked) return 'They already know you want out.'
  if (yearsLeftOn(pro) < 2) return 'Your contract is almost up. You can pick your own team soon.'
  pro.asked = true
  say(life, 'choice', `Your agent asked the ${pro.team} for a trade. You will hear after the season.`)
  return null
}

// ---- The end ----
/** Hang them up. What comes after is a card of its own. */
export function hangUp(life: Life, why = 'Stopped playing', hurt = false, card = true): void {
  const pro = life.sport.pro!
  const played = life.sport.seasons.filter(s => s.at === 'pro').length
  if (playing(life)) endJob(life, why)
  const real = pro.seasons > 0
  Object.assign(pro, { at: 'done', deal: null, ads: 0, left: life.age, asked: false, winter: false })
  if (real) {
    if (!hurt) tell(life, 1, 'good', `You stopped playing at ${life.age}, after ${pro.seasons} season${pro.seasons === 1 ? '' : 's'}, with ${money(pro.earned)} earned.`)
    if (!hurt) big(life, { kind: 'milestone', head: `${pro.seasons} season${pro.seasons === 1 ? '' : 's'}`, sub: `In the ${LEAGUE[pro.league]}` })
    win(life, `Played ${pro.seasons} season${pro.seasons === 1 ? '' : 's'} in the ${LEAGUE[pro.league]}`, clamp(40 + pro.seasons * 5, 45, 96))
  } else say(life, 'choice', played ? `You stopped playing at ${life.age}. You never made an ${LEAGUE[pro.league]} roster, and you were closer than almost anybody.` : `You stopped chasing the ${LEAGUE[pro.league]} at ${life.age}.`)
  if (card) afterCard(life)
}
/** Ways to stay in the building, or leave it. Each one is a real job with the usual checklist. */
const NEXT = [['coaching', 'coach'], ['broadcasting', 'tv'], ['front_office', 'office']] as const
function best(life: Life, careerId: string) {
  const def = careerById(careerId)
  return [...new Set(def.entries.map(e => e.level))].sort((a, b) => b - a).find(l => entryStanding(life, def, l).status === 'ready')
}
function afterCard(life: Life) {
  const pro = life.sport.pro!
  const degree = life.edu.degrees.some(d => ['bachelor', 'master', 'professional'].includes(d.level))
  const last = [...life.sport.seasons].reverse().find(s => s.at === 'college')
  const jobs = NEXT.flatMap(([careerId, id]) => {
    const level = best(life, careerId)
    if (level === undefined) return []
    const lv = careerById(careerId).levels[level]
    return [{ id, label: { coach: 'Coach', tv: 'Call games on TV and radio', office: 'Work in a front office' }[id], detail: `${lv.title}, about ${money(lv.pay[1])} a year` }]
  })
  life.pending.push({
    id: uid(life, 'p'), kind: 'afterball', title: 'What now?', text: `You are ${life.age}, and practice starts without you tomorrow.${pro.habit + pro.kin > 20000 ? ` The good life still costs ${money(pro.habit + pro.kin)} a year.` : ''}`,
    options: [...jobs, ...(!degree && last && life.edu.credits > 0 && !life.edu.current ? [{ id: 'degree', label: 'Finish your degree', detail: `${life.edu.credits} credits done at ${last.team}` }] : []), { id: 'business', label: 'Open something of your own', detail: 'Look at what it costs under Start a Business' }, { id: 'home', label: 'Go home for a while', detail: 'No alarm, no schedule' }],
  })
}
export function resolveAfter(life: Life, option: string) {
  const way = NEXT.find(n => n[1] === option)
  if (way) {
    const def = careerById(way[0])
    const rng = stream(life, 'after')
    const o = makeOpening(life, def, best(life, way[0]) ?? 0, rng)
    // Somebody from your own league gives you the first call
    if (option !== 'tv') o.employer = `the ${rng.pick(P.teams[life.sport.pro!.sport === 'football' ? 'nfl' : 'nba'])}`
    takeJob(life, o)
    return
  }
  if (option === 'degree') {
    const last = [...life.sport.seasons].reverse().find(s => s.at === 'college')!
    const c = SPORTS.colleges.list.find(x => x.name === last.team)
    enroll(life, c?.kind === 'private' ? 'private' : 'in_state', last.team, null)
    return say(life, 'choice', `You went back to ${last.team} to finish. You are the oldest one in the room by a while.`)
  }
  if (option === 'business') return say(life, 'choice', 'You started looking at what it takes to open something of your own.')
  bump(life, 'stress', -8)
  bump(life, 'happiness', 3)
  say(life, 'choice', 'You went home and slept until nine.')
}
/** Every year after you stop: the habits, the fund, and a phone call from the Hall. */
export function afterYear(life: Life) {
  const pro = life.sport.pro
  if (!pro) return
  if (pro.at === 'free' && !life.pending.some(p => p.kind === 'market' || p.kind === 'draft')) {
    // A year in the gym with nobody paying for it
    life.sport.skill[pro.sport] = proNext(life, { age: life.age })
    pro.wear = clamp(pro.wear - 4, 0, 100)
    habits(life, 0)
    say(life, 'info', fresh(life, stream(life, 'nobody'), P.lines.nobody))
    marketCard(life, proSkill(life) >= rulesOf(pro.league).bar ? 'Teams are calling again.' : `A roster spot takes a skill of ${rulesOf(pro.league).bar}, and yours is ${Math.round(proSkill(life))}.`)
    return
  }
  if (pro.at !== 'done') return
  habits(life, 0)
  if (pro.habit < 2500) pro.habit = 0
  pro.fans = pro.fans * P.fans.fade
  const rules = rulesOf(pro.league)
  if (pro.hall !== 'open' || pro.left === null || life.age - pro.left < rules.wait) return
  if (pro.points >= P.hallPoints.need) {
    pro.hall = 'in'
    tell(life, 1, 'good', `You were voted into ${rules.hall}.`)
    big(life, { kind: 'milestone', head: 'Hall of Fame', sub: `${pro.seasons} seasons, ${pro.rings} title${pro.rings === 1 ? '' : 's'}` })
    win(life, `Voted into ${rules.hall}`, 98)
    bump(life, 'happiness', 14)
    bump(life, 'reputation', 12)
    pro.fans = clamp(pro.fans + 25, 0, 100)
  } else {
    pro.hall = 'out'
    if (pro.points >= P.hallPoints.need * 0.6) say(life, 'info', `Your name was on the ballot for ${rules.hall}. It did not get enough votes.`)
  }
}
export const seasonsOnRoster = (life: Life) => life.sport.pro?.seasons ?? 0

/** The player and the job always agree, whatever else happened this year. */
export function fixPro(life: Life) {
  const pro = life.sport.pro
  if (!pro) return
  const on = pro.at === 'team' || pro.at === 'farm' || pro.at === 'abroad'
  if (on && !playing(life)) Object.assign(pro, life.career.retired ? { at: 'done', deal: null, ads: 0, left: life.age } : { at: 'free', deal: null, ads: 0 })
  if (!on && playing(life)) endJob(life, 'Left the team')
}

/** One line about where a pro career stands. */
export function proWord(life: Life): string {
  const pro = life.sport.pro!
  if (pro.at === 'done') return pro.seasons ? `${pro.seasons} season${pro.seasons === 1 ? '' : 's'} in the ${LEAGUE[pro.league]}` : 'Never on a roster'
  if (pro.at === 'free') return 'Waiting for a team to call'
  return pro.at === 'team' ? `${roleName(pro.role)}, ${pro.team}` : pro.at === 'farm' ? `${rulesOf(pro.league).farm}, ${pro.team}` : `Overseas, ${pro.team}`
}
/** Everything between here and the pros, as a checklist anybody can read at eleven. */
export function roadStanding(life: Life): { league: League; standing: Standing; open: boolean } {
  const sport = life.sport.team?.sport ?? life.sport.seasons.at(-1)?.sport ?? (life.pronoun === 'she' ? 'basketball' : 'football')
  const league = leagueOf(life, sport)
  const s = life.sport.seasons
  const at = life.sport.team?.at
  const [school, college] = [s.some(x => x.at === 'high' || x.at === 'middle') || at === 'high' || at === 'middle', s.some(x => x.at === 'college') || at === 'college']
  const last = s.filter(x => x.at === 'college').at(-1)
  return {
    league,
    open: life.age <= SPORTS.eligible.age + SPORTS.eligible.years || active(life) || (!!last && last.age >= life.age - 1),
    standing: judge([
      must('A school team', school || college, school || college ? 'Yes' : 'Not yet', 'Tryouts start in middle school. Train on your own from 10.', 'Middle or high school'),
      must('College ball', college, college ? 'Yes' : 'Not yet', 'Offers start at 16. Junior college counts as a way in.', 'A four-year school'),
      must('Age', life.age >= draftAge(league), String(life.age), SPORTS.draft[league].rule, `${draftAge(league)} or older`),
      atLeast('Skill for a roster spot', rulesOf(league).bar, skillOf(life, sport), 3, whole, 'Practice Harder every year is what gets you there.'),
    ]),
  }
}
/** Years your cash and investments would cover the good life if the pay stopped today. */
export function runway(life: Life): number {
  const cost = starCost(life) + 60000
  return (life.money.cash + life.money.brokerage) / cost
}
