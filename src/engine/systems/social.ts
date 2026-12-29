// School is more than grades: how well known you are, who you sit with, your roommate and your professors.
import { CLUBS, CROWDS, PEOPLE, SOCIAL, SPORTS, clubById, crowdById, type Club, type Crowd } from '../data'
import { teamPop } from './sport'
import type { Life, Person } from '../types'
import { bump, clamp, fresh, inline, say } from '../util'
import { hash, Rng, stream } from '../rng'
import { judge, type Standing } from '../req'
import { condNeeds } from '../standing'
import { campusYear } from '../cond'
import { firstName, meetPerson } from './people'
import { meetSomeone } from './events'

const P = SOCIAL.pop
/** Popularity counts from middle school through a four-year college. */
export const hasScene = (life: Life) => (!!life.edu.k12 && life.edu.k12.stage !== 'elementary') || campusYear(life) > 0
const sceneOf = (life: Life) => (life.edu.k12 ? life.edu.k12.stage : campusYear(life) ? 'college' : '')

export const crowdsHere = (life: Life) => CROWDS.filter(c => c.where.includes(sceneOf(life)))
/** Who you sit with. Nobody in particular counts as the easy crowd every school has. */
export const crowdOf = (life: Life): Crowd | null => {
  const here = crowdsHere(life)
  return here.find(c => c.id === life.edu.crowd) ?? here.find(c => c.start) ?? null
}
export const crowdStanding = (life: Life, c: Crowd): Standing => judge(condNeeds(life, c.needs ?? {}))
export const clubStanding = (life: Life, c: Club): Standing => judge(condNeeds(life, c.needs ?? {}))
export const popWord = (n: number) => SOCIAL.words.filter(w => n >= w.at).at(-1)!.name

export interface Part { label: string; by: number }
/** Everything that decides how well known you are, so the page can show it line by line. */
export function popParts(life: Life): Part[] {
  const { stats, edu } = life
  const crowd = crowdOf(life)
  const club = edu.club ? clubById(edu.club) : null
  const friends = Math.min(P.friends, life.people.filter(p => p.alive && p.role === 'friend' && p.rel >= 40).length)
  return [
    { label: 'How you look', by: (stats.looks - 50) * P.looks },
    { label: crowd?.name ?? 'Your crowd', by: crowd?.pop ?? 0 },
    ...(club ? [{ label: club.name, by: club.pop ?? 0 }] : []),
    ...(life.sport.team ? [{ label: `${SPORTS.sports[life.sport.team.sport].name} team`, by: teamPop(life) }] : []),
    { label: 'Friends', by: friends * P.friend },
    { label: 'Your mood', by: (stats.happiness - 50) * P.mood },
    { label: 'Reputation', by: (stats.reputation - 50) * P.reputation },
  ]
}
export const popTarget = (life: Life) => clamp(P.base + popParts(life).reduce((a, x) => a + x.by, 0), 0, 100)
/** Where next year lands if nothing else happens. */
export const popNext = (life: Life) => clamp(life.edu.pop + (popTarget(life) - life.edu.pop) * P.pace, 0, 100)

/** A new building starts you over, mostly. */
export function newScene(life: Life) {
  const { edu } = life
  const rng = stream(life, 'scene')
  const fresh = P.start + (life.stats.looks - 50) * P.looks + rng.range(-5, 5)
  edu.pop = Math.round(clamp(edu.pop ? fresh * (1 - P.carry) + edu.pop * P.carry : fresh, 5, 90))
  edu.crowd = null
  edu.prof = campusYear(life) ? SOCIAL.prof.start : 0
}

export function setCrowd(life: Life, id: string): string | null {
  const c = crowdsHere(life).find(x => x.id === id)
  if (!c) return 'They are not at your school.'
  const s = crowdStanding(life, c)
  if (s.status !== 'ready') return `${c.name} would not make room yet. ${s.needs.filter(n => !n.ok).map(n => `${n.label}: ${n.need === 'Yes' ? 'needed' : `${n.need} needed, you have ${n.have}`}`).join('. ')}.`
  if (crowdOf(life)?.id === id) return null
  life.edu.crowd = c.start ? null : id
  say(life, 'choice', c.joined)
  return null
}

// ---- Roommate ----
export const roomieOf = (life: Life): Person | null => (life.edu.current && life.edu.mate ? life.people.find(p => p.alive && p.id === life.edu.mate) ?? null : null)
/** Somebody picked by a computer in the housing office. */
export function meetRoommate(life: Life) {
  if (life.housing !== 'campus' || !campusYear(life)) return
  const rng = stream(life, 'roomie')
  const taken = new Set(life.people.map(p => firstName(p)).concat(life.first))
  const first = rng.pick(PEOPLE.first[life.pronoun === 'she' ? 'she' : 'he'].filter(n => !taken.has(n)))
  const [lo, hi] = SOCIAL.roomie.rel
  const p = meetPerson(life, 'friend', life.pronoun === 'she' ? 'she' : 'he', `${first} ${rng.pick(PEOPLE.last)}`, Math.max(18, life.age), rng.int(lo, hi))
  life.edu.mate = p.id
  say(life, 'people', `Your roommate is ${p.name}. You split the room down the middle and agreed on a time for the lights.`)
}
function roomieYear(life: Life) {
  const p = roomieOf(life)
  if (!p) return
  const c = SOCIAL.roomie
  const fit = new Rng(hash(`${life.seed}|roomie|${p.id}`)).range(c.fit[0], c.fit[1])
  p.rel = clamp(p.rel + (fit - p.rel) * c.pace, 0, 100)
  bump(life, 'happiness', (p.rel - c.even) * c.joy)
  if (p.rel < c.bad) bump(life, 'stress', c.badStress)
}

/** One year of lunch tables, hallways and dorm rooms. */
export function socialYear(life: Life, rng: Rng) {
  if (!hasScene(life)) return
  const { edu } = life
  const crowd = crowdOf(life)
  edu.pop = Math.round(popNext(life) * 10) / 10
  bump(life, 'happiness', (edu.pop - 50) * P.joy + (crowd?.joy ?? 0))
  bump(life, 'stress', (crowd?.stress ?? 0) + (edu.pop < P.lonely ? P.lonelyStress : 0))
  bump(life, 'discipline', crowd?.discipline ?? 0)
  bump(life, 'health', crowd?.health ?? 0)
  edu.network = clamp(edu.network + (crowd?.network ?? 0) + (campusYear(life) ? Math.max(0, edu.pop - 50) * P.network : 0), 0, 100)
  if (edu.pop >= P.friendAt && rng.chance(P.friendOdds)) meetSomeone(life, rng)
  if (crowd?.risk && rng.chance(crowd.risk)) {
    life.tally.trouble++
    say(life, 'bad', fresh(life, rng, SOCIAL.trouble))
  }
  // A crowd that asks for something stops saving you a seat when you no longer have it
  if (crowd?.needs && crowdStanding(life, crowd).status === 'no') {
    edu.crowd = null
    say(life, 'info', `You drifted away from ${inline(crowd.name)}.`)
  }
  if (campusYear(life)) {
    const c = SOCIAL.prof
    edu.prof = clamp(edu.prof + c[edu.study] + (edu.club === 'research' ? c.lab : 0), 0, 100)
    roomieYear(life)
  }
}
/** The part of your grades that comes from who you know, not how hard you work. */
export const socialGrades = (life: Life) => (hasScene(life) ? (crowdOf(life)?.grades ?? 0) + (campusYear(life) ? (life.edu.prof / 100) * SOCIAL.prof.grade : 0) : 0)
/** Four years of showing up pays off once, on the way out. */
export function goodbyeCampus(life: Life) {
  if (life.edu.prof < SOCIAL.prof.letter) return
  life.edu.network = clamp(life.edu.network + SOCIAL.prof.network, 0, 100)
  say(life, 'good', 'A professor who knows you well wrote you a strong letter and made two phone calls.')
}
export const joinable = (life: Life, id: string) => { const c = CLUBS.find(x => x.id === id); return !!c && clubStanding(life, c).status === 'ready' }
export { crowdById }
