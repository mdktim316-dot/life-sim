// Coaching: a ladder that starts from the position you played, a record every year, and a Hall of Fame of its own. coaching.json holds the numbers.
import { COACHING, PEOPLE, PROS, SPORTS, careerById, type CoachOption } from '../data'
import type { Coach, CoachLane, CoachPlan, CoachSeason, Fx, League, Life, Opening, PendingOption, SportId } from '../types'
import { big, bump, clamp, fresh, lerp, money, news, round, say, sum, tell, uid, win } from '../util'
import { Rng, hash, stream } from '../rng'
import { atLeast, judge, must, whole, type Need, type Standing } from '../req'
import { endJob, takeJob, type WorkYear } from '../systems/career'
import { power } from '../systems/pro'
import { schoolFor } from '../systems/child'
import { heldLevel } from '../standing'
import { collegeSeasons } from '../cond'

const C = COACHING
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')
const upper = (s: string) => s.replace(/^[a-z]/, c => c.toUpperCase())
const bare = (team: string) => team.replace(/^the /, '')
export const HEAD = 4
export const LANES: CoachLane[] = ['hs', 'college', 'pro']
export const isCoach = (careerId?: string) => careerId === 'coaching'
export const coaching = (life: Life) => isCoach(life.career.job?.careerId)

// ---- Who you were as a player ----
/** The last sport and position you played. What you coach comes from it. */
function played(life: Life): { sport: SportId; pos: string } {
  const pro = life.sport.pro
  if (pro) return { sport: pro.sport, pos: pro.pos }
  const last = [...life.sport.seasons].reverse().find(s => s.at !== 'middle') ?? life.sport.seasons.at(-1)
  return last ? { sport: last.sport, pos: last.pos } : { sport: 'basketball', pos: 'SF' }
}
/** Basketball staffs split by offense, defense and big men. Football goes by position. */
export const pathId = (sport: SportId, pos: string) => (sport === 'football' ? (C.paths.football[pos] ? pos : 'LB') : C.focus[pos] ?? 'defense')
export const coachPath = (life: Life) => { const { sport, pos } = life.career.coach ?? played(life); return C.paths[sport][pathId(sport, pos)] }
export const unitName = (life: Life) => C.sides[coachPath(life).side]
export const coachTitle = (life: Life, level: number) => coachPath(life).titles[level] ?? coachPath(life).titles[level + 1]!
/** The rung after this one. Some positions have no game coordinator between the room and the coordinator. High schools never do. */
export const nextRung = (life: Life, level: number, lane: CoachLane = laneNow(life)) => (level >= HEAD ? null : hasRung(life, lane, level + 1) ? level + 1 : level + 2)
const hasRung = (life: Life, lane: CoachLane, level: number) => !!coachPath(life).titles[level] && C.lanes[lane].craft[level] !== null

// ---- Where the job is ----
const kindOf = (life: Life): 'football' | 'men' | 'women' => ((life.career.coach?.sport ?? played(life).sport) === 'football' ? 'football' : life.pronoun === 'she' ? 'women' : 'men')
export const leagueFor = (life: Life): League => ({ football: 'nfl', men: 'nba', women: 'wnba' } as const)[kindOf(life)]
const collegeOf = (name: string) => SPORTS.colleges.list.find(c => c.name === name)
export const tierOfTeam = (life: Life, team: string) => collegeOf(team)?.[kindOf(life)] || 3
const PRO_TEAMS = new Set(Object.values(PROS.teams).flat())
export function laneOf(employer: string, pool = ''): CoachLane {
  if (pool === 'pro_team' || PRO_TEAMS.has(bare(employer))) return 'pro'
  return collegeOf(employer) ? 'college' : 'hs'
}
export const laneNow = (life: Life): CoachLane => { const job = life.career.job; return job && isCoach(job.careerId) ? laneOf(job.employer, job.pool) : 'pro' }

/** Low, middle and high pay for a rung, wherever the job is. */
export function coachRow(life: Life, level: number, employer = coaching(life) ? life.career.job!.employer : undefined): number[] {
  const lane = employer ? laneOf(employer, employer === life.career.job?.employer ? life.career.job.pool : '') : 'pro'
  return rowFor(life, lane, level, employer && lane === 'college' ? tierOfTeam(life, employer) : 3)
}
export function rowFor(life: Life, lane: CoachLane, level: number, tier = 3): number[] {
  const pick = (rows: (number[] | null)[]) => rows[level] ?? rows[level - 1]!.map((p, i) => (p + rows[level + 1]![i]) / 2)
  if (lane === 'hs') return pick(C.pay.hs)
  if (lane === 'pro') return pick(C.pay[leagueFor(life)])
  const kind = kindOf(life)
  const base = pick(C.pay.college[tier])
  if (kind === 'football') return base
  const floor = pick(C.pay.college['5'])
  return base.map((p, i) => Math.max(floor[i] * 0.9, p * C.pay.scale[kind][level === HEAD ? 1 : 0]))
}

// ---- The record ----
const startCraft = (life: Life) => {
  const c = C.craft
  const pro = life.sport.pro
  return clamp(c.base + life.stats.smarts * c.smarts + Math.min(5, collegeSeasons(life)) * c.college + Math.min(c.proMost, pro?.seasons ?? 0) * c.pro + (pro?.stars ? c.star : 0), 0, 70)
}
/** A save from before coaches had a record starts with the years and the title it already earned. */
export function newCoach(life: Life): Coach {
  const job = coaching(life) ? life.career.job! : null
  const past = life.career.history.some(h => isCoach(h.careerId))
  let craft = startCraft(life)
  if (job || past) for (let i = 0; i < Math.min(40, life.career.exp.sports ?? 0); i++) craft += C.craft.grow * (100 - craft) / C.craft.over
  const had = Math.max(job?.level ?? -1, heldLevel(life, 'coaching'))
  return { ...played(life), craft, had, seat: 0, build: 0, legacy: 0, hall: 'open', plan: { scheme: 'fit', staff: 'loyal', roster: '', star: 'same' }, changed: -9, called: -9, poached: -9, left: null, seasons: [] }
}
export const coachOf = (life: Life): Coach => (life.career.coach ??= newCoach(life))
const peek = (life: Life) => life.career.coach ?? newCoach(life)
export const coachCraft = (life: Life) => peek(life).craft
export const recordOf = (list: CoachSeason[]) => ({ w: sum(list.map(s => s.w)), l: sum(list.map(s => s.l)) })

// ---- What each job asks for ----
export interface Spot { lane: CoachLane; tier: number; level: number }
export const craftBar = (s: Spot) => { const base = C.lanes[s.lane].craft[s.level] ?? 0; return Math.max(0, base + (s.lane === 'college' ? C.lanes.college.tier[s.tier] : 0)) }
export function coachNeeds(life: Life, s: Spot): Need[] {
  const me = peek(life)
  const pro = life.sport.pro?.seasons ?? 0
  const ball = collegeSeasons(life)
  const degree = life.edu.degrees.some(d => ['bachelor', 'master', 'professional'].includes(d.level))
  const real = life.sport.seasons.some(x => x.at !== 'middle') || pro > 0 || me.had >= 0
  const out: Need[] = [must('Played the game', real, real ? 'Yes' : 'No', 'High school, college or pro all count.')]
  if (s.lane === 'hs') out.push(must('A college degree', degree || me.had >= 0, degree ? 'Yes' : 'No', 'High school coaches teach too.'))
  if (s.lane === 'college') out.push(must('A degree or a pro career', degree || pro > 0 || me.had >= 0, degree || pro > 0 ? 'Yes' : 'No'))
  if (s.lane === 'pro') out.push(must('Pro playing or college coaching', pro > 0 || me.had >= 0 || ball >= 2 && degree || me.seasons.length >= 2, pro > 0 ? 'Played' : `${me.seasons.length} years coaching`, 'A season as a pro, two in college with a degree, or two years as a coach.'))
  out.push(atLeast('Coaching skill', craftBar(s), me.craft, 0, whole, 'It grows every year you coach, faster on Work Harder.'))
  if (s.level > 0 && me.had < s.level) {
    let prev = s.level - 1
    while (prev > 0 && !hasRung(life, s.lane, prev)) prev--
    const years = me.seasons.filter(x => x.level >= prev).length
    const waived = (s.level === 1 && pro >= C.proYears) || me.had >= prev
    if (!waived) out.push(atLeast(`Years as ${C.rungs[prev]} or higher`, C.years[s.level], years, 0, whole, 'Any level counts, high school to the pros.'))
    if (s.level === HEAD && s.lane !== 'hs') {
      const proof = me.seasons.some(x => x.level >= 3 && x.rank <= x.of / 4 || x.level === HEAD && x.w > x.l)
      out.push(must('A season that proves it', proof, proof ? 'Yes' : 'Not yet', 'A unit in the top quarter as a coordinator, or a winning season as a head coach anywhere.'))
    }
  }
  return out
}
export const spotStanding = (life: Life, s: Spot): Standing => judge(coachNeeds(life, s))
/** Any way into this rung, easiest first. For the job board and the ladder. */
export function coachStanding(life: Life, level: number, employer?: string): Standing {
  if (employer) { const lane = laneOf(employer); return spotStanding(life, { lane, tier: lane === 'college' ? tierOfTeam(life, employer) : 3, level }) }
  const all = spots().filter(s => s.level === level && hasRung(life, s.lane, level)).map(s => spotStanding(life, s))
  return all.find(s => s.status === 'ready') ?? all.sort((a, b) => a.needs.filter(n => !n.ok).length - b.needs.filter(n => !n.ok).length)[0] ?? judge([must('This step', false, 'Not on your path')])
}
const spots = (): Spot[] => [0, 1, 2, 3, HEAD].flatMap(level => [{ lane: 'hs' as const, tier: 3, level }, ...[1, 2, 3, 4, 5].map(tier => ({ lane: 'college' as const, tier, level })), { lane: 'pro' as const, tier: 3, level }])
/** What the team you are with asks for the next step up. */
export function coachStep(life: Life): { level: number; needs: Need[] } | null {
  const job = life.career.job!
  const lane = laneNow(life)
  const level = nextRung(life, job.level, lane)
  return level === null ? null : { level, needs: coachNeeds(life, { lane, tier: lane === 'college' ? tierOfTeam(life, job.employer) : 3, level }) }
}

// ---- Jobs ----
/** The best rung you could take in every kind of place, best paid first. */
export function openSpots(life: Life): Spot[] {
  const top = new Map<string, Spot>()
  for (const s of spots()) if (hasRung(life, s.lane, s.level) && spotStanding(life, s).status === 'ready') top.set(`${s.lane}:${s.tier}`, s)
  return [...top.values()].filter(s => s.lane !== 'college' || teamsIn(life, s).length > 0).sort((a, b) => rowFor(life, b.lane, b.level, b.tier)[1] - rowFor(life, a.lane, a.level, a.tier)[1])
}
const teamsIn = (life: Life, s: Spot): string[] => (s.lane === 'pro' ? PROS.teams[leagueFor(life)].map(t => `the ${t}`) : SPORTS.colleges.list.filter(c => c[kindOf(life)] === s.tier).map(c => c.name)).filter(t => t !== life.career.job?.employer)
export function coachOpening(life: Life, s: Spot, rng: Rng): Opening {
  const def = careerById('coaching')
  const employer = s.lane === 'hs' ? schoolFor(life, 'high', life.career.job?.employer) : rng.pick(teamsIn(life, s))
  const row = rowFor(life, s.lane, s.level, s.tier)
  const t = clamp(0.35 + (life.career.perf - 50) / 160 + (life.stats.reputation - 50) / 260 + rng.normal(0, 0.08), 0.05, 0.85)
  const pay = t < 0.5 ? lerp(row[0], row[1], t * 2) : lerp(row[1], row[2], t * 2 - 1)
  // Teams share the work across the country. You keep your home, the way pros do
  return { id: uid(life, 'o'), careerId: def.id, level: s.level, title: coachTitle(life, s.level), employer, pool: `coach_${s.lane}`, pay: round(pay, 500), city: life.city, stressShift: 0, status: 'open', specialty: null }
}
/** One opening for a level somebody asked for, in the best place that would take you. */
export const anyOpening = (life: Life, level: number, rng: Rng) => coachOpening(life, openSpots(life).find(s => s.level === level) ?? spots().filter(s => s.level === level && hasRung(life, s.lane, level)).at(0) ?? { lane: 'college', tier: 5, level }, rng)
/** The job board shows one of each: high school, college and the pros. */
export function coachOpenings(life: Life, rng: Rng): Opening[] {
  const open = openSpots(life)
  return LANES.flatMap(lane => { const s = open.find(x => x.lane === lane); return s ? [coachOpening(life, s, rng)] : [] })
}
const laneLine = (life: Life, o: Opening) => { const lane = laneOf(o.employer, o.pool); return lane === 'pro' ? PROS.leagues[leagueFor(life)].name : lane === 'hs' ? 'High school' : SPORTS.tiers.find(t => t.tier === tierOfTeam(life, o.employer))!.name }
const optionOf = (life: Life, o: Opening, i: number): PendingOption => ({ id: String(i), label: `${o.title}, ${bare(o.employer)}`, detail: `${money(o.pay)} a year. ${laneLine(life, o)}` })
type Why = 'start' | 'call' | 'poach' | 'fired'
const ASK: Record<Why, keyof typeof C.cards> = { start: 'start', call: 'call', poach: 'poach', fired: 'fired' }
/** Several jobs on one card. Nothing is taken until you pick. */
export function coachMarket(life: Life, why: Why, was: { level: number; pay: number; lane: CoachLane } | null = null): boolean {
  const rng = stream(life, `coach_${why}`)
  const job = coaching(life) ? life.career.job : null
  let open = openSpots(life)
  const worth = (s: Spot) => rowFor(life, s.lane, s.level, s.tier)[1]
  if (why === 'poach') open = open.filter(s => s.level > job!.level && worth(s) > job!.pay * 0.8 || worth(s) > job!.pay * C.offers.better && s.level >= job!.level)
  // Nobody hands the same chair to somebody who was fired from it last week
  if (why === 'fired' && was) { const less = open.filter(s => s.level < was.level || worth(s) < was.pay * 0.7); if (less.length) open = less }
  const picks: Spot[] = []
  for (const lane of rng.shuffle([...LANES])) { const s = open.find(x => x.lane === lane); if (s) picks.push(s) }
  for (const s of open) if (picks.length < C.offers.most && !picks.includes(s)) picks.push(s)
  if (!picks.length) return false
  const offers = picks.sort((a, b) => worth(b) - worth(a)).slice(0, C.offers.most).map(s => coachOpening(life, s, rng))
  const text = C.cards[ASK[why]]
  life.pending = life.pending.filter(p => p.kind !== 'coach')
  life.pending.push({ id: uid(life, 'p'), kind: 'coach', title: text.title, text: text.text, options: [...offers.map((o, i) => optionOf(life, o, i)), { id: 'no', label: text.no }], data: { offers, why } })
  return true
}
export function resolveCoach(life: Life, option: string, offers: Opening[]) {
  const o = offers[Number(option)]
  if (option === 'no' || !o) return say(life, 'choice', life.career.job ? `You stayed at ${life.career.job.employer}.` : 'You told everybody no for now.')
  takeJob(life, o)
}
/** A new building. The skill comes with you. What you built and how patient they are do not. */
export function joinCoach(life: Life) {
  const me = coachOf(life)
  Object.assign(me, { seat: 0, build: 0, left: null })
  for (const lane of LANES) delete life.memory.flags[`coach_${lane}`]
  life.memory.flags[`coach_${laneNow(life)}`] = life.turn
  if (!me.plan.roster || !rosterFor(life).some(o => o.id === me.plan.roster)) me.plan.roster = rosterFor(life)[0].id
}
export function leaveCoach(life: Life) { const me = coachOf(life); me.left = life.turn; me.had = Math.max(me.had, life.career.job?.level ?? -1) }

// ---- The calls you make ----
export const schemesFor = (life: Life): CoachOption[] => (peek(life).sport === 'basketball' ? C.scheme.basketball : C.scheme[coachPath(life).side as 'offense'])
export const rosterFor = (life: Life): CoachOption[] => C.roster[laneNow(life)]
export const planOptions = (life: Life, what: keyof CoachPlan): CoachOption[] => ({ scheme: schemesFor(life), staff: C.staff, roster: rosterFor(life), star: C.star })[what]
/** Assistants teach and handle players. Hiring and picking players come with the bigger jobs. */
export function planOpen(life: Life, what: keyof CoachPlan): boolean {
  const level = life.career.job?.level ?? 0
  return what === 'staff' ? level >= 3 : what === 'roster' ? level === HEAD || (laneNow(life) === 'college' && level >= 1) : true
}
const planned = (life: Life, what: keyof CoachPlan) => { const list = planOptions(life, what); return list.find(o => o.id === coachOf(life).plan[what]) ?? list.at(-1)! }
export const planNow = planned
export function setCoach(life: Life, what: string, id: string): string | null {
  if (!coaching(life)) return 'You are not coaching right now.'
  const me = coachOf(life)
  if (what === 'call') {
    if (me.called === life.turn) return 'You already called around this year.'
    if (life.pending.some(p => p.kind === 'coach')) return 'Answer the teams that already called.'
    if (!coachMarket(life, 'call')) return 'Nobody has a spot for you this year.'
    me.called = life.turn
    return null
  }
  const key = what as keyof CoachPlan
  if (!(key in me.plan) || !planOptions(life, key).some(o => o.id === id)) return 'That is not one of the choices.'
  if (!planOpen(life, key)) return 'That call belongs to somebody above you.'
  if (key === 'scheme' && me.plan.scheme !== id) me.changed = life.turn
  me.plan[key] = id
  return null
}
export function coachFx(life: Life, fx: NonNullable<Fx['coach']>) {
  if (!coaching(life)) return
  const me = coachOf(life)
  me.craft = clamp(me.craft + (fx.craft ?? 0), 0, 99)
  me.seat = clamp(me.seat + (fx.seat ?? 0), 0, 100)
  me.build = clamp(me.build + (fx.build ?? 0), -C.buildMost, C.buildMost)
}

// ---- A season ----
/** Share of a bell curve below z, close enough for a ranking. */
const below = (z: number) => 1 / (1 + Math.exp(-1.7 * z))
export const seatWord = (n: number) => (n >= C.seat.fire ? 'They are asking around' : n >= 35 ? 'Warm' : n >= 15 ? 'Fine' : 'Safe')
const strength = (life: Life, team: string) => power(life, leagueFor(life), bare(team), life.turn) - 50

export function coachYear(life: Life): WorkYear {
  const job = life.career.job!
  const me = coachOf(life)
  const rng = stream(life, 'coach')
  const lane = laneNow(life)
  const L = C.lanes[lane]
  const league = PROS.leagues[leagueFor(life)]
  const tier = lane === 'college' ? tierOfTeam(life, job.employer) : 3
  const level = job.level
  const title = job.title
  const team = job.employer
  const effort = life.career.effort

  // What you learned this year, and what you are building
  const pace = C.craft.grow + (effort === 'high' ? C.craft.high : effort === 'low' ? C.craft.low : 0)
  me.craft = clamp(me.craft + pace * (100 - me.craft) / C.craft.over, 0, 99)
  const on = (['scheme', 'star', 'staff', 'roster'] as const).filter(k => planOpen(life, k)).map(k => planned(life, k))
  const reach = level === HEAD ? 1 : level === 3 ? 0.4 : 0.1
  me.build = clamp(me.build * C.buildFade + sum(on.map(o => o.build ?? 0)) * reach, -C.buildMost, C.buildMost)

  // How good the roster is, and how much of the year was you
  const roster = strength(life, team) + me.build
  let edge = clamp((me.craft - craftBar({ lane, tier, level })) * C.win.craft, -7, 9) + (life.career.perf - 55) * C.win.perf - C.win.usual
  let swing = 1
  for (const o of on) {
    edge += (o.edge ?? 0) + (o.talent ?? 0) * clamp(roster, -12, 14) + (o.weak ?? 0) * clamp(-roster, -4, 12)
    swing *= o.swing ?? 1
  }
  if (me.changed === life.turn - 1) edge -= C.switch
  // A strong school plays strong schools, so an average coach there wins less than the school's name says
  const base = lane === 'college' ? 0.5 + (SPORTS.tiers.find(t => t.tier === tier)!.win - 0.5) * C.win.college : L.base!
  const games = lane === 'pro' ? league.games : L.games![me.sport]
  const pct = clamp(base + roster * C.win.perPower + edge * C.share[level] * C.win.perEdge + rng.normal(0, L.noise * swing), 0.03, 0.97)
  const w = clamp(Math.round(games * pct), 0, games)
  const real = w / games

  // Where your unit finished
  const of = lane === 'pro' ? league.per : L.of!
  const share = below((strength(life, team) * 0.6 + me.build * 0.5 + edge * C.unit[level] * 1.3 + rng.normal(0, 6 * swing)) / 9)
  const rank = clamp(1 + Math.floor((1 - share) * of), 1, of)
  const unit = unitName(life)
  const group = lane === 'pro' ? `in the ${league.name}` : L.group!

  // January
  const final = lane === 'pro' ? league.final : L.final!
  const made = real >= (lane === 'pro' ? C.win.proMakes : C.win.makes)
  const rounds = typeof L.rounds === 'number' ? L.rounds : L.rounds[me.sport]
  let won = 0
  while (made && won < rounds && rng.chance(clamp(C.win.round + (real - 0.6) * C.win.perWin, 0.25, C.win.best))) won++
  const champ = made && won === rounds
  const post = !made ? C.post.none : champ ? (lane === 'pro' ? upper(league.ring) : L.title!) : won === rounds - 1 ? put(C.post.final, { final }) : won ? put(C.post.in, { n: String(won + 1) }) : C.post.first

  // Awards
  const awards: string[] = []
  if (level === HEAD) {
    const chance = clamp((real - base) * 2.2 + (champ ? 0.15 : 0), 0, 0.7)
    if (L.awards[0] && rng.chance(chance)) awards.push(L.awards[0])
    if (rng.chance(chance * 0.35)) awards.push(put(L.awards[1]!, { league: league.name }))
  }
  if (rank === 1) awards.push(put(L.unitAward, { unit, league: league.name }))

  // What it adds to your name
  const G = C.legacy
  const weight = L.weight * (lane === 'college' ? (G.lower as Record<string, number>)[tier] : 1)
  const honors = awards.filter(a => a.includes('Coach of the Year')).length
  const raw = level === HEAD
    ? G.head.season + (real > 0.5 ? G.head.winning : 0) + (made ? G.head.playoffs : 0) + (won >= rounds - 1 ? G.head.final : 0) + (champ ? G.head.title : 0) + honors * G.head.award[honors > 1 ? 1 : 0]
    : level === 3 ? (champ ? G.coord.title : 0) + (rank <= of / 4 ? G.coord.top : 0) + (rank === 1 ? G.coord.award : 0)
    : (champ ? G.assistant.title : 0) + (rank <= of / 4 ? G.assistant.top : 0) + (rank === 1 ? G.assistant.award : 0)
  const pts = Math.round(raw * weight * 10) / 10
  me.legacy = Math.round((me.legacy + pts) * 10) / 10
  if (champ) me.craft = clamp(me.craft + C.craft.title, 0, 99)
  const season: CoachSeason = { age: life.age, lane, team, level, title, w, l: games - w, post, unit, rank, of, awards, pts, ...(champ ? { champ: true as const } : {}) }
  me.seasons.push(season)
  me.had = Math.max(me.had, level)

  const words = { team: upper(team), record: `${w}-${games - w}`, unit, rank: ordinal(rank), of: String(of), group }
  tell(life, 3, real >= 0.55 ? 'good' : real >= 0.42 ? 'work' : 'bad', `${put(fresh(life, rng, C.lines[real >= 0.55 ? 'good' : real >= 0.42 ? 'even' : 'bad']), words)} ${put(fresh(life, rng, C.lines.unit), words)}${made && !champ ? ` ${post}.` : ''}`)
  bump(life, 'happiness', (real - base) * 14)
  bump(life, 'reputation', level === HEAD ? (real - base) * 14 + (made ? 1 : 0) : (0.5 - rank / of) * 3)
  if (champ) {
    tell(life, 1, 'good', put(fresh(life, rng, C.lines.champ), { team }))
    big(life, { kind: 'milestone', head: post, sub: `${title}, ${bare(team)}` })
    win(life, `${post} as ${level === HEAD ? 'a head coach' : 'a coach'}, ${bare(team)}`, clamp(48 + level * 9 + (lane === 'pro' ? 10 : lane === 'college' ? 4 : -8), 40, 96))
    bump(life, 'happiness', 8)
    bump(life, 'reputation', level === HEAD ? 7 : 3)
  }
  if (honors) win(life, awards.filter(a => a.includes('Coach of the Year')).at(-1)!, lane === 'pro' ? 88 : lane === 'college' ? 74 : 52)

  // How patient they are
  const S = C.seat
  const early = job.yearsAtLevel <= 1 ? S.first : 1
  if (level === HEAD) {
    const miss = base - 0.03 - real
    me.seat += (miss > 0 ? miss * S.loss * early : miss * S.win) - S.calm - (champ ? S.title : 0)
  } else if (level === 3) me.seat += rank / of > S.unitLow ? (rank / of - S.unitLow) * S.unitPer * early : -S.unitCalm
  else me.seat -= S.calm
  me.seat = clamp(me.seat + sum(on.map(o => o.seat ?? 0)) + (life.career.perf < 30 ? 15 : 0), 0, 100)

  const salary = job.pay
  const bonus = made && level > 0 ? round(job.pay * C.pay.bonus * (champ ? 2 : 1) * (won + 1) / (rounds + 1), 100) : 0
  const out = me.seat >= S.fire && rng.chance(clamp((me.seat - S.fire + 25) / 60, 0, S.max))
  const swept = !out && level < HEAD && level > 0 && lane !== 'hs' && real < S.cleanBelow && rng.chance(S.clean)
  if (out || swept) {
    const was = { level, pay: job.pay, lane }
    tell(life, 2, 'bad', put(fresh(life, rng, swept ? C.lines.clean : lane === 'pro' ? C.lines.firedPro : C.lines.fired), { team: upper(team) }))
    news(life, 'fired', { employer: team })
    const buyout = lane !== 'hs' && level >= 3 ? round(job.pay * C.pay.buyout, 1000) : 0
    if (buyout) say(life, 'money', `They still owed you ${money(buyout)}, and they paid it.`)
    bump(life, 'happiness', -9)
    bump(life, 'reputation', level === HEAD ? -5 : -2)
    endJob(life, 'Fired')
    coachMarket(life, 'fired', was)
    return { salary, bonus, other: buyout }
  }

  // Next year's money
  const row = coachRow(life, level)
  const [lo, hi] = C.pay.raise
  const room = clamp((row[2] - job.pay) / (row[2] - row[0]), 0, 1)
  job.pay = Math.round(job.pay * (1 + (champ ? 0.15 : lerp(lo, hi, clamp((real - 0.4) * 2.5, 0, 1))) * (0.2 + 0.8 * room)))
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)

  // A good year makes the phone ring
  if (life.turn - me.poached >= C.offers.every && (rank <= of / 4 || champ || (level === HEAD && real > base + 0.1)) && rng.chance(C.offers.odds) && coachMarket(life, 'poach')) me.poached = life.turn
  return { salary, bonus, other: 0 }
}
export const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`

// ---- The Hall ----
/** The Hall that fits where most of your name was made. */
export function hallOf(life: Life): string {
  const me = peek(life)
  const at = (lane: CoachLane) => sum(me.seasons.filter(s => s.lane === lane).map(s => s.pts))
  const best = me.seasons.length ? [...LANES].sort((a, b) => at(b) - at(a))[0] : laneNow(life)
  return best === 'hs' ? C.legacy.halls.hs : C.legacy.halls[me.sport][best]
}
export function hallStanding(life: Life): Standing {
  const me = peek(life)
  const away = me.left !== null && life.turn - me.left >= C.legacy.wait
  return judge([atLeast('Legacy', C.legacy.need, Math.floor(me.legacy), 0, whole, 'Winning as a head coach adds the most.'),
    must('A finished career', away || me.seasons.length >= C.legacy.or, away ? 'Done coaching' : `${me.seasons.length} seasons`, undefined, `A year away, or ${C.legacy.or} seasons`)])
}
export function hallYear(life: Life) {
  const me = life.career.coach
  if (!me || me.hall === 'in' || hallStanding(life).status !== 'ready') return
  const hall = hallOf(life)
  const { w, l } = recordOf(me.seasons)
  me.hall = 'in'
  tell(life, 1, 'good', `You were voted into ${hall} as a coach${life.sport.pro?.hall === 'in' ? '. You were already in as a player, and almost nobody has done both' : ''}.`)
  const titles = me.seasons.filter(s => s.champ).length
  big(life, { kind: 'milestone', head: 'Hall of Fame coach', sub: `${w}-${l}, ${titles} title${titles === 1 ? '' : 's'}` })
  win(life, `Voted into ${hall} as a coach`, 97)
  bump(life, 'happiness', 14)
  bump(life, 'reputation', 12)
}

/** Words for coaching events: the team, your unit, and the best player you have. The same player stays for three years. */
export function coachWords(life: Life, taken: Set<string>): Record<string, string> {
  const job = life.career.job
  if (!job || !isCoach(job.careerId)) return {}
  const rng = new Rng(hash(`star|${life.seed}|${job.employer}|${Math.floor(life.turn / 3)}`))
  const names = PEOPLE.first[kindOf(life) === 'women' ? 'she' : 'he'].filter(n => !taken.has(n))
  const star = rng.pick(names)
  return { team: job.employer, unit: unitName(life), star, backup: rng.pick(names.filter(n => n !== star)), sport: SPORTS.sports[peek(life).sport].word }
}
