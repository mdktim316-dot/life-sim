// School teams: tryouts, the work you put in, the season, recruiting and college ball. sports.json holds the numbers.
import { NAMES, PEOPLE, SPORTS, sportPos, stateSchool, type SportsCollege, type Tier5 } from '../data'
import type { Athlete, League, Life, Season, SportId, Team, TeamRole, TeamWork } from '../types'
import { bump, clamp, fresh, lerp, money, news, say, tell } from '../util'
import { hash, Rng, stream } from '../rng'
import { atLeast, gpaText, judge, missingLine, must, whole, type Need, type Standing } from '../req'
import { currentGpa } from '../cond'
import { condNeeds } from '../standing'
import { charge } from './wallet'
import { costQuote, enroll, family, homeStates, reprice } from './school'

const C = SPORTS
export const ROLES: TeamRole[] = ['bench', 'rotation', 'starter', 'captain', 'star']
export const roleName = (r: TeamRole) => C.roles[ROLES.indexOf(r)].name
export const roleAt = (r: TeamRole) => ROLES.indexOf(r)
export const newAthlete = (): Athlete => ({ fit: C.fit.rest, work: 'practice', extras: [], skill: {}, team: null, seasons: [], rating: 0, why: '', commit: null, tried: null, drilled: null, used: 0, stay: false, nil: 0, pro: null })
/** Girls play basketball here. Boys can pick. */
export const sportsFor = (life: Life): SportId[] => (life.pronoun === 'she' ? C.women : C.men) as SportId[]
const curve = (list: number[][], x: number) => {
  if (x <= list[0][0]) return list[0][1]
  for (let i = 1; i < list.length; i++) if (x <= list[i][0]) return lerp(list[i - 1][1], list[i][1], (x - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))
  return list[list.length - 1][1]
}

// ---- The body you have ----
/** What you were born with. It never moves, so it is worked out instead of stored. */
export const talentOf = (life: Life) => Math.round(clamp(new Rng(hash(`talent|${life.seed}|${life.first}`)).normal(C.athletic.mid, C.athletic.spread), 0, 100))
export const bodyAge = (age: number) => curve(C.athletic.ages, age)
export function athletic(life: Life, fit = life.sport.fit): number {
  const a = C.athletic
  return clamp((talentOf(life) * a.talent + life.stats.health * a.health + fit * a.fit) * bodyAge(life.age), 0, 100)
}
export const athleticWord = (n: number) => C.athletic.words.filter(w => n >= w.at).at(-1)!.name
/** How much of a grown player is here yet. */
export const grown = (age: number) => curve(C.ages, age)

// ---- Skill ----
const workOf = (id: TeamWork) => C.work.find(w => w.id === id)!
export const extrasOf = (ids: string[]) => C.extras.filter(e => ids.includes(e.id))
export const styleOf = (id: string) => C.styles.find(s => s.id === id)!
export const skillOf = (life: Life, sport: SportId) => life.sport.skill[sport] ?? athletic(life) * 0.3 * grown(life.age)
export interface Plan { work?: TeamWork; extras?: string[] }
/** Where this much work ends up once you are grown. */
export function ceiling(life: Life, over: Plan = {}): number {
  const { sport } = life
  const style = sport.team ? styleOf(sport.team.style) : null
  const raw = workOf(over.work ?? sport.work).base + talentOf(life) * C.talentPull + extrasOf(over.extras ?? sport.extras).reduce((a, e) => a + e.skill, 0) + (style?.skill ?? 0)
  return clamp(raw * (1 - Math.max(0, C.sick - life.stats.health) / C.sick * C.sickPull), 0, 99)
}
/** What you will be at this age if you keep it up from now. */
export function skillNext(life: Life, over: Plan = {}, age = life.age + 1, from = skillOf(life, life.sport.team?.sport ?? 'basketball')): number {
  const goal = ceiling(life, over) * grown(age)
  return clamp(from + (goal - from) * (goal > from ? C.pace : C.fade), 0, 99)
}

// ---- Teams ----
export interface Level { at: Team['at']; name: string; tier: number; bars: number[]; games: number; scale: number; power: number; gpa: number; try: { athletic: number; skill: number; gpa: number } }
export const tierOf = (n: number): Tier5 => C.tiers.find(t => t.tier === n) ?? C.tiers[C.tiers.length - 1]
const COLLEGES = C.colleges.list as SportsCollege[]
export const collegeOf = (name: string) => COLLEGES.find(c => c.name === name)
const genderKey = (life: Life, sport: SportId) => (sport === 'football' ? 'football' : life.pronoun === 'she' ? 'women' : 'men') as 'football' | 'men' | 'women'
export const teamTier = (life: Life, c: SportsCollege, sport: SportId) => c[genderKey(life, sport)]
function levelAt(life: Life, at: Team['at'], name: string, tier: number, sport: SportId): Level {
  if (at === 'college') {
    const t = tierOf(tier)
    const big = tier <= 4
    return { at, name, tier, bars: t.bars, games: sport === 'football' ? 12 : 31, scale: 1, power: t.power, gpa: C.eligible.floors[clamp(life.sport.used, 0, 4)], try: { athletic: 48 - tier * 2, skill: t.try, gpa: big ? C.eligible.entry : 2.2 } }
  }
  const l = C.levels[at]
  const seeded = new Rng(hash(`team|${life.seed}|${name}|${sport}`)).normal(0, 9)
  return { at, name, tier: 0, bars: l.bars, games: l.games[sport], scale: l.scale, power: l.power + seeded, gpa: l.gpa, try: { ...l.try, skill: l.try.skill + (at === 'high' ? Math.max(0, life.age - 14) * 3 : 0) } }
}
/** The school team you could play for right now, or null if there is none. */
export function schoolTeam(life: Life, sport: SportId): Level | null {
  const { k12, current } = life.edu
  if (k12) return k12.stage === 'elementary' ? null : levelAt(life, k12.stage, k12.name, 0, sport)
  if (!current || !['associate', 'bachelor'].includes(current.level)) return null
  if (current.programId === 'community') return levelAt(life, 'juco', current.schoolName, 0, sport)
  const c = collegeOf(current.schoolName)
  const tier = c ? teamTier(life, c, sport) : current.programId === 'private' ? 5 : 4
  return tier ? levelAt(life, 'college', current.schoolName, tier, sport) : null
}
export const levelOf = (life: Life): Level | null => { const t = life.sport.team; return t ? levelAt(life, t.at, t.name, t.tier, t.sport) : null }
export const canPlay = (life: Life) => sportsFor(life).some(s => !!schoolTeam(life, s))

export function roleFor(life: Life, skill: number, bars: number[]): TeamRole {
  if (skill >= bars[3]) return 'star'
  if (skill >= bars[2] && life.stats.discipline >= C.captain.discipline) return 'captain'
  return skill >= bars[1] ? 'starter' : skill >= bars[0] ? 'rotation' : 'bench'
}
/** What it takes to move up one spot. Null at the top. */
export function nextRole(life: Life): { role: TeamRole; standing: Standing } | null {
  const t = life.sport.team
  const level = levelOf(life)
  if (!t || !level || t.role === 'star') return null
  const i = roleAt(t.role) + 1
  const needs: Need[] = [atLeast('Skill', level.bars[i - 1], skillOf(life, t.sport), 6, whole, 'Practice harder, or add film and weights.')]
  if (ROLES[i] === 'captain') needs.push(atLeast('Discipline', C.captain.discipline, life.stats.discipline, 6, whole, 'Practicing and studying hard both raise it.'))
  return { role: ROLES[i], standing: judge(needs) }
}
/** What a tryout asks for, all of it on the page before you go. */
export function tryStanding(life: Life, sport: SportId, posId: string): Standing {
  const level = schoolTeam(life, sport)
  if (!level) return judge([must('A school team', false, 'none where you are')])
  const p = sportPos(sport, posId)
  const { athletic: extra = 0, ...stats } = p.needs
  const needs: Need[] = [atLeast('Athletic', level.try.athletic + extra, athletic(life), 4, whole, 'Training and health raise it.')]
  if (level.try.skill > 0) needs.push(atLeast('Skill', level.try.skill, skillOf(life, sport), 4, whole, 'A year of training on your own adds to it.'))
  const gpa = currentGpa(life)
  if (gpa) needs.push(atLeast('GPA', level.at === 'college' && life.edu.current?.gpaYears ? level.gpa : level.try.gpa, gpa, 0, gpaText, 'You have to stay above it to play.'))
  if (Object.keys(stats).length) needs.push(...condNeeds(life, { stats: Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, [v as number, null]])) }))
  return judge(needs)
}
export const triedThisYear = (life: Life) => life.sport.tried === life.turn

const coachName = (life: Life, key: string) => { const r = new Rng(hash(`coach|${life.seed}|${key}`)); return `${r.pick(PEOPLE.first[r.chance(0.12) ? 'she' : 'he'])} ${r.pick(PEOPLE.last)}` }
const coachStyle = (life: Life, key: string) => new Rng(hash(`style|${life.seed}|${key}`)).pick(C.styles).id
const word = (sport: SportId) => C.sports[sport].word
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k] ?? '')

function join(life: Life, sport: SportId, pos: string, level: Level, share = 0) {
  const role = roleFor(life, skillOf(life, sport), level.bars)
  life.sport.skill[sport] = skillOf(life, sport)
  life.sport.team = { sport, pos, at: level.at, name: level.name, tier: level.tier, role, years: 0, coach: coachName(life, `${level.name}|${sport}`), style: coachStyle(life, `${level.name}|${sport}`), share }
}
/** One tryout a year. Meet what they ask for and you are on the team. */
export function tryOut(life: Life, sport: SportId, posId: string): string | null {
  if (!sportsFor(life).includes(sport)) return 'That team is not open to you.'
  if (life.sport.team) return 'You are already on a team.'
  const level = schoolTeam(life, sport)
  if (!level) return life.edu.k12 ? 'Teams start in middle school.' : 'There is no team to try out for where you are.'
  if (level.at !== 'middle' && level.at !== 'high' && !yearsOfBall(life)) return 'Your college eligibility is used up. The clock starts at 19 and runs five years.'
  if (triedThisYear(life)) return 'Tryouts are once a year. Train, and come back next year.'
  const s = tryStanding(life, sport, posId)
  const rng = stream(life, 'tryout')
  life.sport.tried = life.turn
  const pos = sportPos(sport, posId).name.toLowerCase()
  if (s.status === 'no' || (s.status === 'close' && !rng.chance(s.odds))) {
    say(life, 'bad', put(fresh(life, rng, C.lines.miss), { team: level.name, sport: word(sport), missing: missingLine(s) }))
    bump(life, 'happiness', -3)
    return null
  }
  join(life, sport, posId, level)
  say(life, 'good', put(fresh(life, rng, C.lines.made), { team: level.name, sport: word(sport), pos }))
  bump(life, 'happiness', 4)
  return null
}
/** A year of getting ready on your own. */
export function drill(life: Life, sport: SportId): string | null {
  if (!sportsFor(life).includes(sport)) return 'That is not your sport here.'
  if (life.sport.team) return 'You already practice with a team.'
  if (life.age < 10) return 'You can start training at 10.'
  if (life.sport.drilled === life.turn) return 'You trained for it this year already.'
  life.sport.drilled = life.turn
  life.sport.skill[sport] = clamp(skillOf(life, sport) + C.fit.drillSkill, 0, 99)
  life.sport.fit = clamp(life.sport.fit + C.fit.drill, 0, 100)
  bump(life, 'health', 1.5)
  bump(life, 'discipline', 0.8)
  say(life, 'choice', fresh(life, stream(life, 'drill'), C.lines.drill))
  return null
}
export function quitTeam(life: Life): string | null {
  const t = life.sport.team
  if (!t) return 'You are not on a team.'
  say(life, 'choice', `You quit the ${word(t.sport)} team at ${t.name}.${t.share > 0 ? ' The scholarship went with it.' : ''}`)
  const paid = t.share > 0
  leaveTeam(life)
  if (paid) reprice(life)
  return null
}
export function leaveTeam(life: Life) {
  life.sport.team = null
  life.sport.stay = false
}

// ---- What the team takes out of a week ----
export const teamHours = (life: Life, over: Plan = {}) => (life.sport.team ? workOf(over.work ?? life.sport.work).hours + extrasOf(over.extras ?? life.sport.extras).reduce((a, e) => a + e.hours, 0) : 0)
export const teamGrades = (life: Life, over: Plan = {}) => (life.sport.team ? workOf(over.work ?? life.sport.work).grades : 0)
export const teamPop = (life: Life) => (life.sport.team ? C.roles[roleAt(life.sport.team.role)].pop : 0)
export const extraCost = (life: Life, id: string) => (life.edu.k12 ? Math.round(C.extras.find(e => e.id === id)!.cost * (1 - Math.max(family(life).covers, family(life).covers < 0.5 ? 1 : 0))) : 0)
/** The chance of getting hurt this year, with the way you work now. */
export function hurtOdds(life: Life, over: Plan = {}): number {
  const t = life.sport.team
  if (!t) return 0
  const extras = extrasOf(over.extras ?? life.sport.extras)
  return clamp(C.hurt[t.sport] * workOf(over.work ?? life.sport.work).hurt * extras.reduce((a, e) => a * e.hurt, 1) * (1 + (60 - life.stats.health) * C.hurt.health), 0.02, 0.5)
}

// ---- Eligibility ----
/** The grades it takes to suit up, and whether you have them. */
export function gradeStanding(life: Life): Need {
  const level = levelOf(life)!
  return atLeast('GPA', level.gpa, currentGpa(life) || 4, 0, gpaText, 'Study Harder, or practice a little less.')
}
/** Five years at most, and the clock starts at 19 whether you are playing or not. */
export const yearsOfBall = (life: Life) => clamp(C.eligible.age + C.eligible.years - life.age, 0, Math.max(0, C.eligible.years - life.sport.used))

// ---- The season ----
const list = (l: string[]) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`)
const comma = (n: number) => Math.round(n).toLocaleString('en-US')
/** Numbers that fit the position, for how well it went and how much you played. */
export function statLine(sport: SportId, posId: string, q: number, games: number, share: number, scale: number): string {
  const played = Math.max(1, Math.round(games * Math.min(1, share * 1.15)))
  return list(sportPos(sport, posId).stats.map(([label, lo, hi, how]) => {
    const per = lerp(lo as number, hi as number, q)
    if (how === -1) return `${Math.round(per)} percent made`
    if (how === -2) return `${(per * (0.55 + scale * 0.45) * (0.3 + 0.7 * share)).toFixed(1)} ${label}`
    const n = label === 'starts' ? played : per * (lo > hi ? 1 : 0.55 + scale * 0.45) * played * (0.45 + 0.55 * share)
    const shown = how === 1 ? (Math.round(n * 2) / 2).toFixed(1).replace('.0', '') : comma(n)
    return `${shown} ${shown === '1' ? (label as string).replace(/(ch)es\b|s\b/, '$1') : label}`
  })) + (sport === 'basketball' ? ' a game' : '')
}
interface Outcome { record: string; how: 'title' | 'deep' | 'in' | 'out'; rate: number }
export function teamYear(rng: Rng, level: Level, sport: SportId, role: TeamRole, power: number, play: number): Outcome {
  const s = C.season
  const base = level.at === 'college' ? tierOf(level.tier).win : 0.5
  const rate = clamp(base + (power - level.power + (level.at === 'college' ? 0 : level.power - 50)) * s.swing + s.you[sport] * Math.max(0, roleAt(role) - 1) * play + rng.normal(0, s.noise), 0.05, 1.1)
  const marks = level.at === 'college' ? s.marks.college : s.marks.school
  const reach = rate - (level.at === 'college' ? tierOf(level.tier).reach[sport] : 0)
  const how = reach >= marks[2] ? 'title' : reach >= marks[1] ? 'deep' : reach >= marks[0] ? 'in' : 'out'
  const wins = clamp(Math.round(level.games * Math.min(rate, how === 'title' ? 0.97 : 0.94)), 0, level.games)
  return { record: `${wins}-${level.games - wins}`, how, rate }
}
const ending = (level: Level, sport: SportId, o: Outcome, rng: Rng): string => {
  const key = level.at === 'college' ? sport : level.at
  if (o.how === 'out') return ''
  if (level.at === 'college' && level.tier >= (sport === 'football' ? 4 : 5) && o.how !== 'in') return o.how === 'title' ? `You won the ${level.tier === 5 ? 'Division II ' : 'FCS '}title.` : 'You lost in the semifinal.'
  const l = (C.lines[o.how] as Record<string, string | string[]>)[key]
  return typeof l === 'string' ? l : rng.pick(l)
}
function awardsFor(at: Season['at'], role: TeamRole, skill: number): string[] {
  const a = (C.awards as Record<string, Record<string, string | number>>)[at] ?? {}
  if (role === 'star' && a.best && skill >= (a.bestAt as number)) return [a.best as string]
  return a[role] ? [a[role] as string] : []
}

/** Training you have put in, for anybody at any age. Runs every year. */
export function fitYear(life: Life) {
  const sp = life.sport
  const goal = sp.pro && sp.pro.at !== 'done' ? workOf(sp.work).fit : sp.team ? clamp(workOf(sp.work).fit + extrasOf(sp.extras).reduce((a, e) => a + e.fit, 0), 0, 95) : life.freeTime === 'fitness' ? C.fit.gym : C.fit.rest
  sp.fit = clamp(sp.fit + (goal - sp.fit) * C.fit.pace, 0, 100)
  if (sp.team) return
  sp.nil = 0
  // Somebody who plays for a living already trained this year
  if (sp.pro && sp.pro.at !== 'done') return
  // A sport you put down leaves slowly
  for (const s of Object.keys(sp.skill) as SportId[]) if (sp.drilled !== life.turn - 1) sp.skill[s] = sp.skill[s]! * 0.96
  if (!life.edu.k12 && life.age > C.recruit.last) sp.rating = 0
}

/** One year on a team: practice, the season, your role, what scouts think and what it did to the rest of your life. */
export function teamSeason(life: Life) {
  const sp = life.sport
  const t = sp.team
  const level = levelOf(life)
  if (!t || !level) return
  const rng = stream(life, 'season')
  const work = workOf(sp.work)
  const extras = extrasOf(sp.extras)
  const style = styleOf(t.style)
  const before = skillOf(life, t.sport)
  const was = t.role
  const fine = gradeStanding(life).ok
  for (const e of extras) if (e.cost) charge(life, Math.min(life.money.cash, extraCost(life, e.id)))

  // Practice, and the risk that comes with it
  const hurt = rng.chance(hurtOdds(life)) ? rng.weighted(C.hurt.list.filter(h => life.age >= (h.from ?? 0)), h => h.odds) : null
  const gain = skillNext(life, {}, life.age, before) - before
  sp.skill[t.sport] = clamp(before + gain * (fine ? 1 : 0.5) * (hurt ? 1 - hurt.miss * 0.5 : 1) - (hurt?.skill ?? 0), 0, 99)
  const skill = sp.skill[t.sport]!
  t.role = roleFor(life, skill, level.bars)
  t.years++
  if (t.at === 'college' || t.at === 'juco') sp.used++

  // The season itself
  const play = fine ? 1 - (hurt?.miss ?? 0) : 0
  const role = C.roles[roleAt(t.role)]
  const q = clamp((skill - level.bars[0]) / (level.bars[3] + 8 - level.bars[0]) + rng.normal(0, 0.07), 0, 1)
  const o = teamYear(rng, level, t.sport, t.role, level.power + style.power, play)
  const awards = play >= 0.55 ? awardsFor(t.at, t.role, skill) : []
  const line = play < 0.1 ? '' : t.role === 'bench' ? `You got into ${Math.max(1, Math.round(level.games * 0.25 * play))} of ${level.games} games` : statLine(t.sport, t.pos, q, level.games, role.share * play, level.scale)
  const pos = sportPos(t.sport, t.pos).name.toLowerCase()
  sp.seasons.push({ age: life.age, at: t.at, team: t.name, sport: t.sport, pos: t.pos, role: t.role, line, record: o.record, awards, ...(o.how === 'title' ? { title: true } : {}) })

  if (!fine) say(life, 'bad', put(fresh(life, rng, C.lines.sat), { need: level.gpa.toFixed(1), gpa: currentGpa(life).toFixed(2) }))
  if (hurt) {
    say(life, 'bad', hurt.miss >= 1 ? `You got ${hurt.name} and missed the whole season.` : `You got ${hurt.name} and missed ${Math.max(1, Math.round(level.games * hurt.miss))} games.`)
    bump(life, 'health', -hurt.health)
    bump(life, 'happiness', -2 - hurt.miss * 6)
    if (hurt.miss >= 0.7) news(life, 'hurtBad', { name: hurt.name })
  }
  const [up, down] = [C.lines.up as Record<string, string>, C.lines.down as Record<string, string>]
  if (fine && t.role !== was) {
    const better = roleAt(t.role) > roleAt(was)
    say(life, better ? 'good' : 'bad', better ? up[t.role] : down[t.role])
  }
  const end = ending(level, t.sport, o, rng)
  if (play > 0) {
    const what = t.role === 'bench' ? `${line}.` : `${roleName(t.role)} at ${pos}: ${line}.`
    tell(life, 3, o.how === 'title' || awards.length ? 'good' : 'info', `${what} ${/^(You|I) /.test(end) && o.how === 'title' ? `${t.name} went ${o.record}. ${end}` : `${t.name} went ${o.record}. ${end}`}${awards.length ? ` ${awards[0]}.` : ''}`.trim())
    if (o.how === 'title' && t.at !== 'middle') news(life, 'champions', { team: t.name })
  }

  // The rest of your life
  bump(life, 'stress', work.stress + extras.reduce((a, e) => a + e.stress, 0) + style.stress)
  bump(life, 'health', work.health * (life.stats.health > 85 ? 0.4 : 1))
  bump(life, 'happiness', work.happy + role.happy * play + style.happy + (o.rate - 0.5) * 6)
  bump(life, 'discipline', { coast: 0.3, practice: 1.1, hard: 1.9 }[sp.work] * (life.stats.discipline > 85 ? 0.4 : 1))
  if (awards.length) bump(life, 'reputation', 1.2)
  if (t.at === 'high' && life.age >= C.recruit.from) scouts(life, { hurt: hurt?.miss ?? 0, fine, gain, was })
  sp.nil = t.at === 'college' && play > 0 ? nilOf(life) : 0
  if (sp.nil > 1500) tell(life, 4, 'money', `Your name and likeness brought in ${money(sp.nil)} this year.`)
}

// ---- Recruiting ----
export const starsOf = (rating: number) => C.recruit.steps.filter(s => rating >= s).length
/** What a grown-up version of you looks like to a scout, with what they saw this year. */
export function ratingOf(life: Life): number {
  const t = life.sport.team
  if (!t) return 0
  const r = C.recruit
  return clamp(skillOf(life, t.sport) / grown(life.age) + (r.role as Record<string, number>)[t.role] + (life.sport.extras.includes('camp') ? r.camp : 0), 0, 100)
}
/** Scouts look once a year, and say what changed their mind. */
function scouts(life: Life, y: { hurt: number; fine: boolean; gain: number; was: TeamRole }) {
  const sp = life.sport
  const t = sp.team!
  const old = sp.rating
  const r = C.recruit
  sp.rating = clamp(ratingOf(life) + (y.hurt >= 0.5 ? r.hurt : 0) + (y.fine ? 0 : r.sat), 0, 100)
  const [from, to] = [starsOf(old), starsOf(sp.rating)]
  const up = sp.rating >= old
  sp.why = !y.fine ? 'You were ineligible, and coaches noticed.'
    : y.hurt >= 0.5 ? 'You missed most of the season hurt.'
    : up && roleAt(t.role) > roleAt(y.was) ? `You are a ${roleName(t.role).toLowerCase()} now, and there is film of it.`
    : up && sp.extras.includes('camp') ? 'Scouts saw you up close at camp.'
    : up && sp.work === 'hard' ? 'All the extra work is showing.'
    : up ? 'You are getting better every year.'
    : roleAt(t.role) < roleAt(y.was) ? 'You played less than last year.'
    : 'Other players your age are passing you.'
  // A promise only holds while they still want you
  if (sp.commit && !offers(life).some(o => o.school.name === sp.commit)) {
    tell(life, 2, 'bad', `${sp.commit} stopped calling. ${sp.why} You are not committed anywhere now.`)
    sp.commit = null
  }
  if (from === to) return
  const n = (k: number) => (k === 0 ? 'no stars' : `${k} star${k === 1 ? '' : 's'}`)
  tell(life, 2, to > from ? 'good' : 'bad', `Recruiting: you went from ${n(from)} to ${n(to)}. ${sp.why}`)
  if (to === 5) news(life, 'fiveStar')
}
export type Aid = 'full' | 'part' | 'walk'
export interface Offer {
  school: SportsCollege; sport: SportId; tier: number; aid: Aid; share: number; programId: string
  coach: string; style: string; /** What they tell you about playing time, and the year you would start by */ play: string; first: TeamRole; starts: number | null
  you: number; full: number; standing: Standing
}
/** In college, or already done with high school and still young enough to sign. */
export const canSign = (life: Life) => {
  const { edu, sport } = life
  if (edu.k12) return !!sport.team && life.age >= C.recruit.offers
  if (edu.current) return !!sport.team && ['college', 'juco'].includes(sport.team.at) && sport.used >= 1 && yearsOfBall(life) > 0
  if (edu.level === 'none' || edu.degrees.some(d => d.level !== 'associate') || !yearsOfBall(life)) return false
  const last = sport.seasons.at(-1)
  return !!last && (last.at === 'high' ? sport.rating > 0 && life.age <= C.recruit.last : last.at !== 'middle' && last.age >= life.age - 1)
}
/** Past high school, coaches go by what you can do now instead of stars. */
const played = (life: Life) => (life.edu.current ? true : !!life.sport.seasons.length && life.sport.seasons.at(-1)!.at !== 'high')
const lastBall = (life: Life) => life.sport.team ?? (() => { const s = life.sport.seasons.at(-1); return s ? { sport: s.sport, pos: s.pos, name: s.team } : null })()
/** Every college that wants you, best team first. The same year always gives the same list. */
export function offers(life: Life): Offer[] {
  const from = lastBall(life)
  if (!from || !canSign(life)) return []
  const { sport } = from
  const portal = !life.edu.k12 && played(life)
  const rng = new Rng(hash(`offers|${life.seed}|${sport}|${portal ? life.sport.used : 0}`))
  const home = homeStates(life)
  const pool = COLLEGES.filter(c => teamTier(life, c, sport) > 0 && c.name !== life.edu.current?.schoolName)
  const seen = C.recruit.seen as Record<string, number>
  const picked = [1, 2, 3, 4, 5].flatMap(tier => {
    const here = rng.shuffle(pool.filter(c => teamTier(life, c, sport) === tier))
    const near = here.filter(c => home.includes(c.state))
    return [...near.slice(0, 1), ...here.filter(c => c !== near[0])].slice(0, seen[tier] + (near.length ? 1 : 0))
  })
  const skill = skillOf(life, sport)
  const stars = starsOf(life.sport.rating)
  return picked.flatMap(school => {
    const tier = teamTier(life, school, sport)
    const t = tierOf(tier)
    const aid: Aid | null = portal
      ? skill >= t.bars[1] - 2 ? 'full' : skill >= t.bars[0] ? 'part' : skill >= t.try ? 'walk' : null
      : stars >= t.full ? 'full' : stars >= t.part ? 'part' : stars >= t.walk && skill >= t.try ? 'walk' : null
    return aid ? [makeOffer(life, school, from.sport, tier, aid)] : []
  }).sort((a, b) => b.share - a.share || a.tier - b.tier)
}
function makeOffer(life: Life, school: SportsCollege, sport: SportId, tier: number, aid: Aid): Offer {
  const programId = school.kind === 'private' ? (NAMES.schools.ivy.includes(school.name) ? 'ivy' : 'private') : homeStates(life).includes(school.state) ? 'in_state' : 'out_state'
  const share = C.recruit.share[aid] * (aid === 'full' && tier === 5 ? 0.6 : 1)
  const q = costQuote(life, programId, school.name)
  const key = `${school.name}|${sport}`
  const style = coachStyle(life, key)
  const bars = tierOf(tier).bars
  // Their pitch: what happens if you keep working like this
  let s = skillOf(life, sport)
  let first: TeamRole = 'bench'
  let starts: number | null = null
  const wait = life.edu.k12 ? 18 - life.age : 0
  for (let y = 1; y <= wait + 4; y++) {
    s = skillNext(life, {}, life.age + y, s) + (y > wait ? styleOf(style).skill * 0.3 : 0)
    if (y <= wait) continue
    if (y === wait + 1) first = roleFor(life, s, bars)
    if (starts === null && s >= bars[1]) starts = y - wait
  }
  const gpa = school.gpa ?? (tier === 5 ? 2.2 : C.eligible.entry)
  return {
    school, sport, tier, aid, share, programId, coach: coachName(life, key), style, first, starts,
    play: starts === 1 ? 'Starts year one' : starts ? `Starts by year ${starts}` : roleAt(first) > 0 ? 'Off the bench' : 'Fighting for a jersey',
    you: Math.round(q.you * (1 - share)), full: q.yearly,
    standing: judge([atLeast('GPA', gpa, currentGpa(life), 0, gpaText, 'Study Harder before you sign.')]),
  }
}
/** How good the school is once the games are over. */
export function schoolQuality(c: SportsCollege): string {
  const known = stateSchool(c.name)
  return NAMES.schools.ivy.includes(c.name) || known?.tier === 3 ? 'One of the best schools in the country' : known?.tier === 2 || (c.gpa ?? 0) >= 3.2 || (c.kind === 'private') ? 'Strong school' : 'Solid school'
}
export const aidName = (o: Pick<Offer, 'aid' | 'share'>) => (o.aid === 'walk' ? 'Walk-on' : o.share >= 1 ? 'Full scholarship' : 'Partial scholarship')
/** Say yes to a school. In high school it is a promise, after that it is a signature. */
export function sign(life: Life, name: string): string | null {
  if (!canSign(life)) return life.edu.k12 ? 'Offers open at 16.' : 'Nobody can sign you right now.'
  const o = offers(life).find(x => x.school.name === name)
  if (!o) return 'They do not have an offer out to you.'
  if (o.standing.status !== 'ready') return `${name} cannot take you yet. ${missingLine(o.standing)}.`
  if (life.edu.k12) {
    if (life.sport.commit === name) return null
    const was = life.sport.commit
    life.sport.commit = name
    tell(life, 2, 'good', `${was ? `You backed out on ${was} and committed` : 'You committed'} to ${name}. ${aidName(o)}, ${o.play.toLowerCase()}.`)
    bump(life, 'happiness', was ? 1 : 5)
    return null
  }
  arrive(life, o)
  return null
}
/** Move in, get a locker, start over at the bottom of the depth chart. */
export function arrive(life: Life, o: Offer) {
  const pos = lastBall(life)!.pos
  const moved = !!life.edu.current
  leaveTeam(life)
  enroll(life, o.programId, o.school.name, null, { share: o.share, words: o.aid === 'walk' ? '' : aidName(o).toLowerCase() })
  const level = levelAt(life, 'college', o.school.name, o.tier, o.sport)
  join(life, o.sport, pos, level, o.share)
  const t = life.sport.team!
  t.coach = o.coach
  t.style = o.style
  if (o.share >= 1) life.memory.flags.full_ride ??= life.turn
  life.sport.commit = null
  if (moved) say(life, 'choice', `You went through the transfer portal to play ${word(o.sport)} at ${o.school.name}.`)
}
/** High school is over: the list a coach would have in front of them, best first, with your promise on top. */
export function signingDay(life: Life): Offer[] {
  const all = offers(life).filter(o => o.standing.status === 'ready')
  const mine = all.find(o => o.school.name === life.sport.commit)
  return [...(mine ? [mine] : []), ...all.filter(o => o !== mine)].slice(0, mine ? 2 : 3)
}
/** A team belongs to a school. Leave the school and you leave the team, unless the next one has room for you. */
export function fixTeam(life: Life) {
  const t = life.sport.team
  if (!t) return
  const level = schoolTeam(life, t.sport)
  if (level && level.name === t.name && level.at === t.at) return
  leaveTeam(life)
  if (!level || !life.edu.k12) return
  const s = tryStanding(life, t.sport, t.pos)
  if (s.status === 'no') return say(life, 'bad', put(C.lines.stayed, { sport: word(t.sport), team: level.name, missing: missingLine(s) }))
  join(life, t.sport, t.pos, level)
  say(life, 'good', put(C.lines.moved[0], { sport: word(t.sport), team: level.name }))
}

// ---- College ball ----
export function nilOf(life: Life): number {
  const t = life.sport.team
  if (!t || t.at !== 'college') return 0
  const n = C.nil
  const base = t.sport === 'football' ? n.football : life.pronoun === 'she' ? n.women : n.men
  return Math.round((base * tierOf(t.tier).nil * (n.role as Record<string, number>)[t.role] * ((n.pos as Record<string, number>)[t.pos] ?? 1)) / 100) * 100
}
export const leagueOf = (life: Life, sport: SportId): League => (sport === 'football' ? 'nfl' : life.pronoun === 'she' ? 'wnba' : 'nba')
export const LEAGUE: Record<League, string> = { nfl: 'NFL', nba: 'NBA', wnba: 'WNBA' }
/** What a front office sees: skill, how young you are, and what you did on the field. */
export function stockOf(life: Life, plan: { skill?: number; role?: TeamRole; age?: number } = {}): number {
  const t = life.sport.team ?? life.sport.seasons.at(-1)
  if (!t) return 0
  const s = C.stock
  const age = plan.age ?? life.age
  const tier = 'tier' in t ? tierOf(t.tier).stock : 0
  return clamp((plan.skill ?? skillOf(life, t.sport)) + Math.max(-2, s.at - age) * (t.sport === 'football' ? s.youngFootball : s.young) + (s.role as Record<string, number>)[plan.role ?? t.role] + tier, 0, 100)
}
/** Which pick that is worth. Null means nobody calls. */
export function pickFor(league: League, stock: number): number | null {
  const l = C.stock[league]
  if (stock < l[l.length - 1][0]) return null
  if (stock >= l[0][0]) return 1
  for (let i = 1; i < l.length; i++) if (stock >= l[i][0]) return Math.round(lerp(l[i][1], l[i - 1][1], (stock - l[i][0]) / (l[i - 1][0] - l[i][0])))
  return null
}
export const PER_ROUND: Record<League, number> = { nfl: 32, nba: 30, wnba: 15 }
export const roundOf = (league: League, pick: number) => Math.min(league === 'nfl' ? 7 : league === 'nba' ? 2 : 3, Math.ceil(pick / PER_ROUND[league]))
export const pickWords = (league: League, pick: number | null) => (pick === null ? 'Undrafted for now' : pick <= 5 ? `Top five, around pick ${pick}` : `Round ${roundOf(league, pick)}, around pick ${pick}`)
/** Where players your age at your position stand, 1 is the best in the country. */
export const rankOf = (score: number) => Math.max(1, Math.round(Math.exp((C.stock.rank[0] - score) / C.stock.rank[1])))
/** The people ahead of you and behind you at your position. */
export interface Rival { name: string; skill: number; year: string; me?: boolean }
export function depth(life: Life): Rival[] {
  const t = life.sport.team
  const level = levelOf(life)
  if (!t || !level) return []
  const r = new Rng(hash(`depth|${life.seed}|${t.name}|${t.sport}|${life.turn}`))
  const mine = Math.round(skillOf(life, t.sport))
  const names = r.shuffle([...PEOPLE.first[life.pronoun === 'she' ? 'she' : 'he']]).filter(n => n !== life.first)
  const years = level.at === 'middle' ? ['sixth grade', 'seventh grade', 'eighth grade'] : ['freshman', 'sophomore', 'junior', 'senior']
  const starts = mine >= level.bars[1]
  const first = starts ? mine - r.int(2, 9) : Math.max(mine + r.int(1, 4), Math.round(level.bars[1]) + r.int(0, 6))
  const second = mine >= level.bars[0] ? Math.min(first, mine) - r.int(3, 9) : Math.max(mine + 1, Math.round(level.bars[0]) + r.int(0, 3))
  const rows: Rival[] = [first, second].map((skill, i) => ({ name: `${names[i]} ${r.pick(PEOPLE.last)}`, skill: Math.max(1, skill), year: r.pick(years) }))
  return [...rows, { name: `${life.first} ${life.last}`, skill: mine, year: '', me: true }].sort((a, b) => b.skill - a.skill || (a.me ? -1 : 1))
}
/** The youngest you can be drafted, from the real rules. */
export const draftAge = (league: League) => C.draft[league].age
/** An old save had one school team with no name. It becomes one of these two. */
export function adoptTeam(life: Life) {
  const sports = sportsFor(life)
  const rng = new Rng(hash(`adopt|${life.seed}`))
  const sport = rng.pick(sports)
  const level = schoolTeam(life, sport)
  if (!level) return
  life.sport.fit = 60
  life.sport.skill[sport] = Math.round((51 + talentOf(life) * C.talentPull) * grown(life.age) * clamp(0.5 + life.edu.clubYears * 0.2, 0.5, 1))
  join(life, sport, rng.pick(C.sports[sport].positions).id, level)
}
/** Another season after the credits are done, while the clock allows it. */
export const staying = (life: Life) => life.sport.team?.at === 'college' && life.sport.stay && yearsOfBall(life) > 0
