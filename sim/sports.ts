// How far each kind of player gets. Run: npx tsx sim/sports.ts [lives per group]
import { newLife, perform, randomSetup, type Action, type Life } from '../src/engine'
import { SPORTS } from '../src/engine/data'
import type { SportId } from '../src/engine/types'
import { hash, Rng } from '../src/engine/rng'
import { offers, pickFor, leagueOf, rankOf, skillOf, starsOf, stockOf, talentOf, tryStanding } from '../src/engine/systems/sport'

export type Player = 'casual' | 'hard' | 'max'
/** casual plays for fun, hard always practices harder, max adds every extra, studies and stays healthy */
export function playSport(seed: number, sport: SportId, she: boolean, kind: Player, until = 23, watch?: (life: Life) => void): Life {
  const rng = new Rng(hash(`sports|${seed}`))
  const life = newLife({ ...randomSetup(seed), pronoun: she ? 'she' : 'he' }, seed)
  const act = (a: Action) => perform(life, a)
  const pos = rng.pick(SPORTS.sports[sport].positions).id
  let guard = 0
  while (!life.dead && (life.age < until || life.pending.length) && guard++ < 400) {
    if (life.pending.length) {
      const card = life.pending[0]
      const open = card.options.filter(o => !o.disabled)
      const pick = card.kind === 'path' ? (open.find(o => o.id.startsWith('sign:')) ?? open.find(o => o.id.startsWith('enroll:') && !o.id.includes('community')) ?? open.find(o => o.id.startsWith('enroll:')) ?? open[0]) : card.kind === 'event' ? rng.pick(open) : open[0]
      if (act({ t: 'choose', option: pick.id })) act({ t: 'choose', option: open[open.length - 1].id })
      continue
    }
    if (life.edu.k12 || life.edu.current) {
      act({ t: 'study', value: kind === 'max' ? 'hard' : 'coast' })
      const drills = life.age >= (kind === 'casual' ? 99 : kind === 'hard' ? 12 : 10)
      if (!life.sport.team) {
        const spots = SPORTS.sports[sport].positions.map(p => ({ id: p.id, s: tryStanding(life, sport, p.id) })).filter(x => x.s.status === 'ready')
        if (spots.length && (kind !== 'casual' || life.age >= 14)) act({ t: 'tryout', sport, pos: spots.find(x => x.id === pos)?.id ?? spots[0].id })
        if (!life.sport.team && drills) act({ t: 'drill', sport })
      }
      if (life.sport.team) {
        act({ t: 'teamWork', value: kind === 'casual' ? 'practice' : 'hard' })
        if (kind === 'max') for (const e of SPORTS.extras) act({ t: 'teamExtra', id: e.id, on: true })
      }
    }
    if (kind === 'max') act({ t: 'freeTime', value: 'fitness' })
    watch?.(life)
    act({ t: 'age' })
  }
  return life
}
const pct = (n: number, d: number) => `${Math.round((n / Math.max(1, d)) * 100)}%`
if (process.argv[1]?.endsWith('sports.ts')) {
  const n = Number(process.argv[2] ?? 60)
  for (const [sport, she] of [['football', false], ['basketball', false], ['basketball', true]] as [SportId, boolean][]) for (const kind of ['casual', 'hard', 'max'] as Player[]) {
    let hs = 0, called = 0, full = 0, college = 0, best = [0, 0, 0, 0, 0, 0], drafted = 0, titles = 0, seasons = 0, hurt = 0
    const at18: number[] = [], at22: number[] = [], roles: Record<string, number> = {}, tiers: Record<string, number> = {}
    for (let i = 0; i < n; i++) {
      let top = 0, pick: number | null = null
      const life = playSport(i * 17 + 5, sport, she, kind, 23, l => {
        if (l.edu.k12 && l.age === 17 && l.sport.team) { const o = offers(l); if (o.some(x => x.aid !== 'walk')) called++; if (o.some(x => x.aid === 'full')) full++ }
        if (l.age === 17) { at18.push(skillOf(l, sport)); top = starsOf(l.sport.rating) }
        if (l.sport.team?.at === 'college') { tiers[l.sport.team.tier] = (tiers[l.sport.team.tier] ?? 0) + 1; roles[l.sport.team.role] = (roles[l.sport.team.role] ?? 0) + 1; pick = pickFor(leagueOf(l, sport), stockOf(l)) ?? pick }
      })
      best[top]++
      if (life.sport.seasons.some(s => s.at === 'high')) hs++
      if (life.sport.seasons.some(s => s.at === 'college')) college++
      seasons += life.sport.seasons.length
      titles += life.sport.seasons.filter(s => s.title).length
      hurt += life.log.filter(e => /and missed/.test(e.text)).length
      if (pick) drafted++
      at22.push(skillOf(life, sport))
    }
    const avg = (l: number[]) => (l.reduce((a, b) => a + b, 0) / Math.max(1, l.length)).toFixed(0)
    console.log(`${sport} ${she ? 'women' : 'men'} ${kind}: high school ${pct(hs, n)}, called ${pct(called, n)}, full ${pct(full, n)}, college ${pct(college, n)}, projected ${pct(drafted, n)} | stars ${best.join('/')} | skill 17 ${avg(at18)}, 23 ${avg(at22)} | titles ${(titles / Math.max(1, seasons) * 100).toFixed(0)}%, hurt ${(hurt / Math.max(1, seasons) * 100).toFixed(0)}% | tiers ${JSON.stringify(tiers)} roles ${JSON.stringify(roles)}`)
  }
  void talentOf; void rankOf
}
