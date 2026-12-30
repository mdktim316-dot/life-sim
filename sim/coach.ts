// Plays coaching careers from many starts and says how far they get. Run: npx tsx sim/coach.ts 60
import { newLife, step, type Life } from '../src/engine'
import { coachMarket, openSpots, planOptions, recordOf } from '../src/engine/careers/coach'
import { stream } from '../src/engine/rng'
import { babySetup } from '../tests/helpers'

/** Somebody who just finished playing, set up by hand so a run takes seconds. */
export function player(seed: number, sport: 'football' | 'basketball', pos: string, pro: number, she = false): Life {
  let life = newLife({ ...babySetup(), pronoun: she ? 'she' : 'he' }, seed)
  life.age = 22 + pro; life.turn = life.age; life.pending = []
  life.edu.k12 = null; life.edu.level = 'bachelor'
  life.edu.degrees = [{ level: 'bachelor', schoolName: 'Purdue University', schoolType: 'in_state', major: 'communications', gpa: 3.1, age: 22 }] as Life['edu']['degrees']
  life.stats = { ...life.stats, health: 85, smarts: 60, discipline: 60, happiness: 65, stress: 35 }
  for (let i = 0; i < 4; i++) life.sport.seasons.push({ age: 18 + i, at: 'college', team: 'Purdue University', sport, pos, role: 'starter', line: '', record: '7-5', awards: [] })
  if (pro) life.sport.pro = { league: sport === 'football' ? 'nfl' : she ? 'wnba' : 'nba', sport, pos, at: 'done', team: '', role: 'starter', deal: null, since: 22, pick: 40, seasons: pro, here: 0, idle: 0, agent: 'self', focus: [], tough: false, winter: false, asked: false, chem: 50, wear: 40, fans: 30, earned: 0, ads: 0, points: 10, rings: 0, mvps: 0, stars: 0, hall: 'out', left: life.age }
  life.housing = 'roommates'
  return life
}
/** Takes the best job, works hard, and calls around when stuck. */
export function coachLife(start: Life, hard = true, until = 68): Life {
  let life = start
  const rng = stream(life, 'bot')
  const act = (a: Parameters<typeof step>[1]) => { const r = step(life, a); if (!r.error) life = r.state; return r.error }
  coachMarket(life, 'start')
  for (let guard = 0; guard < 900 && !life.dead && life.age < until; guard++) {
    const card = life.pending[0]
    if (card) {
      const pick = card.kind === 'coach' ? card.options[0] : card.options.filter(o => !o.disabled)[rng.int(0, card.options.filter(o => !o.disabled).length - 1)]
      const error = act({ t: 'choose', option: pick.id })
      if (error) life.pending.shift()
      continue
    }
    if (life.career.job && hard) act({ t: 'effort', value: 'high' })
    if (life.career.job?.careerId === 'coaching') {
      act({ t: 'askPromotion' })
      for (const what of ['scheme', 'staff', 'roster', 'star'] as const) if (rng.chance(0.1)) act({ t: 'coach', what, id: rng.pick(planOptions(life, what)).id })
    } else if (openSpots(life).length) coachMarket(life, 'start')
    if (!life.pending.length) act({ t: 'age' })
  }
  return life
}
if (process.argv[1]?.endsWith('coach.ts')) {
  const n = Number(process.argv[2] ?? 40)
  for (const [name, sport, pos, pro, she, hard] of [['DB, no pro', 'football', 'DB', 0, false, true], ['QB, 8 pro', 'football', 'QB', 8, false, true], ['QB, normal work', 'football', 'QB', 0, false, false], ['K, no pro', 'football', 'K', 0, false, true], ['PG, no pro', 'basketball', 'PG', 0, false, true], ['C, 10 pro', 'basketball', 'C', 10, false, true], ['PF woman', 'basketball', 'PF', 4, true, true]] as const) {
    const all = Array.from({ length: n }, (_, i) => coachLife(player(500 + i, sport, pos, pro, she), hard)).map(l => l.career.coach!)
    const share = (f: (c: (typeof all)[number]) => boolean) => `${Math.round(100 * all.filter(f).length / n)}%`
    const avg = (f: (c: (typeof all)[number]) => number) => Math.round(10 * all.reduce((s, c) => s + f(c), 0) / n) / 10
    const heads = all.flatMap(c => c.seasons.filter(s => s.level === 4))
    const r = recordOf(heads)
    console.log(name.padEnd(17), 'head', share(c => c.seasons.some(s => s.level === 4)), 'college head', share(c => c.seasons.some(s => s.level === 4 && s.lane === 'college')), 'pro head', share(c => c.seasons.some(s => s.level === 4 && s.lane === 'pro')), 'age', avg(c => c.seasons.find(s => s.level === 4 && s.lane !== 'hs')?.age ?? 68),
      'hall', share(c => c.hall === 'in'), 'legacy', avg(c => c.legacy), 'titles', avg(c => c.seasons.filter(s => s.champ).length), 'teams', avg(c => new Set(c.seasons.map(s => s.team)).size), 'seasons', avg(c => c.seasons.length), 'win', Math.round(100 * r.w / (r.w + r.l)))
  }
}
