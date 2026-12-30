import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { step, type Life } from '../src/engine'
import { COACHING, SPORTS } from '../src/engine/data'
import { coachMarket, coachPath, hallOf, hallStanding, hallYear, laneOf, newCoach, nextRung, openSpots, recordOf, spotStanding } from '../src/engine/careers/coach'
import { resolveAfter } from '../src/engine/systems/pro'
import { openingStanding, refreshOpenings } from '../src/engine/systems/career'
import { ladder } from '../src/engine/ladder'
import { pack, unpack, upgrade } from '../src/save/format'
import { coachLife, player } from '../sim/coach'

/** Takes the first job on a fresh card. */
const hired = (life: Life, lane?: 'hs' | 'college' | 'pro'): Life => {
  coachMarket(life, 'start')
  const offers = life.pending[0].data!.offers as { employer: string; pool: string }[]
  const i = lane ? offers.findIndex(o => laneOf(o.employer, o.pool) === lane) : 0
  return step(life, { t: 'choose', option: String(i) }).state
}
const titles = (sport: 'football' | 'basketball', pos: string) => coachPath(player(1, sport, pos, 0)).titles.filter(Boolean)

describe('the path follows the position', () => {
  it('for a defensive back and a quarterback', () => {
    expect(titles('football', 'DB')).toEqual(['Assistant defensive backs coach', 'Defensive backs coach', 'Defensive passing game coordinator', 'Defensive coordinator', 'Head coach'])
    expect(titles('football', 'QB')).toEqual(['Assistant quarterbacks coach', 'Quarterbacks coach', 'Offensive coordinator', 'Head coach'])
  })
  it('for every position there is', () => {
    for (const sport of ['football', 'basketball'] as const) for (const p of SPORTS.sports[sport].positions) {
      const list = titles(sport, p.id)
      expect(list.length, p.id).toBeGreaterThanOrEqual(4)
      expect(list.at(-1)).toBe('Head coach')
      expect(ladder(player(1, sport, p.id, 0), 'coaching').slice(1).map(r => r.title)).toEqual(list)
    }
  })
  it('shows pay for the place you are in', () => {
    const life = hired(player(2, 'football', 'DB', 6), 'college')
    const row = ladder(life, 'coaching').find(r => r.level === life.career.job!.level)!
    expect(life.career.job!.pay).toBeGreaterThanOrEqual(row.pay![0] * 0.99)
    expect(life.career.job!.pay).toBeLessThanOrEqual(row.pay![1] * 1.01)
  })
  it('gives basketball an offense, defense or big man focus', () => {
    expect(coachPath(player(1, 'basketball', 'PG', 0)).side).toBe('offense')
    expect(coachPath(player(1, 'basketball', 'SF', 0)).side).toBe('defense')
    expect(coachPath(player(1, 'basketball', 'C', 0)).side).toBe('big')
    expect(titles('basketball', 'PG')[0]).toBe('Player development coach')
  })
  it('skips the steps a position or a high school does not have', () => {
    expect(nextRung(player(1, 'football', 'QB', 0), 1, 'pro')).toBe(3)
    expect(nextRung(player(1, 'football', 'DB', 0), 1, 'pro')).toBe(2)
    expect(nextRung(player(1, 'football', 'DB', 0), 1, 'hs')).toBe(3)
  })
})

describe('getting hired', () => {
  it('offers high school, college and the pros to somebody who played for years', () => {
    const lanes = new Set(openSpots(player(3, 'football', 'QB', 9)).map(s => s.lane))
    expect([...lanes].sort()).toEqual(['college', 'hs', 'pro'])
  })
  it('lets a college player start in a high school or a college', () => {
    for (const lane of ['hs', 'college'] as const) {
      const life = hired(player(4, 'football', 'DB', 0), lane)
      expect(life.career.job).toMatchObject({ careerId: 'coaching', level: 0, title: 'Assistant defensive backs coach' })
      expect(laneOf(life.career.job!.employer, life.career.job!.pool)).toBe(lane)
    }
  })
  it('takes you when you meet everything, on the job board too', () => {
    const life = player(5, 'basketball', 'PG', 0)
    refreshOpenings(life)
    const mine = life.career.openings.filter(o => o.careerId === 'coaching')
    expect(mine.length).toBeGreaterThan(0)
    for (const o of mine) {
      expect(openingStanding(life, o).status).toBe('ready')
      expect(step(life, { t: 'applyJob', openingId: o.id }).error).toBeUndefined()
    }
  })
  it('asks more of a bigger job', () => {
    const life = player(6, 'football', 'LB', 0)
    expect(spotStanding(life, { lane: 'pro', tier: 3, level: 4 }).status).toBe('no')
    expect(spotStanding(life, { lane: 'hs', tier: 3, level: 0 }).status).toBe('ready')
  })
  it('is what coaching means after a pro career', () => {
    const life = player(7, 'football', 'WR', 8)
    resolveAfter(life, 'coach')
    expect(life.pending[0].kind).toBe('coach')
    expect(life.pending[0].options.length).toBeGreaterThan(2)
  })
  it('lets you call around once a year and say no', () => {
    let life = hired(player(8, 'football', 'QB', 6))
    const before = life.career.job
    life = step(life, { t: 'coach', what: 'call', id: '' }).state
    life = step(life, { t: 'choose', option: 'no' }).state
    expect(life.career.job).toEqual(before)
    expect(step(life, { t: 'coach', what: 'call', id: '' }).error).toContain('already')
  })
})

describe('a season', () => {
  it('writes down the record, the playoffs and where the unit ranked', () => {
    let life = hired(player(9, 'football', 'DB', 0), 'college')
    life = step(life, { t: 'age' }).state
    const s = life.career.coach!.seasons[0]
    expect(s.w + s.l).toBe(12)
    expect(s.rank).toBeGreaterThanOrEqual(1)
    expect(s.rank).toBeLessThanOrEqual(s.of)
    expect(s.unit).toBe('defense')
    expect(s.post.length).toBeGreaterThan(3)
    expect(unpack(pack(life)).career.coach).toEqual(life.career.coach)
  })
  it('only lets you make the calls your job has', () => {
    const life = hired(player(10, 'football', 'QB', 0), 'hs')
    expect(step(life, { t: 'coach', what: 'staff', id: 'best' }).error).toBeTruthy()
    const next = step(life, { t: 'coach', what: 'scheme', id: 'air' })
    expect(next.error).toBeUndefined()
    expect(next.state.career.coach!.plan.scheme).toBe('air')
  })
  it('fires head coaches who lose, and somebody else hires them', () => {
    let fired = 0
    for (let seed = 0; seed < 12; seed++) {
      let life = hired(player(20 + seed, 'football', 'QB', 8), 'college')
      Object.assign(life.career.job!, { level: 4, title: 'Head coach', yearsAtLevel: 3, pay: 900000 })
      Object.assign(life.career.coach!, { had: 4, craft: 60, seat: 98, build: -18 })
      life.career.perf = 20
      life.pending = []
      life = step(life, { t: 'age' }).state
      if (life.career.job) continue
      fired++
      expect(life.career.history.at(-1)!.why).toBe('Fired')
      const card = life.pending.find(p => p.kind === 'coach')!
      expect(card.options.length).toBeGreaterThan(1)
      life.pending = [card]
      const back = step(life, { t: 'choose', option: '0' }).state
      expect(back.career.job!.careerId).toBe('coaching')
      expect(back.career.job!.employer).not.toBe(life.career.history.at(-1)!.employer)
      expect(back.career.coach!.seasons.length).toBe(1)
    }
    expect(fired).toBeGreaterThan(5)
  })
})

describe('the Hall of Fame', () => {
  it('takes a coach with enough legacy who is done, apart from the player vote', () => {
    const life = player(11, 'football', 'QB', 8)
    const me = (life.career.coach = newCoach(life))
    me.legacy = COACHING.legacy.need
    me.seasons.push({ age: 40, lane: 'pro', team: 'the Chicago Bears', level: 4, title: 'Head coach', w: 12, l: 5, post: 'No playoffs', unit: 'offense', rank: 3, of: 32, awards: [], pts: 150 })
    expect(hallStanding(life).status).not.toBe('ready')
    me.left = life.turn - 1
    hallYear(life)
    expect(me.hall).toBe('in')
    expect(life.sport.pro!.hall).toBe('out')
    expect(hallOf(life)).toBe('the Pro Football Hall of Fame')
  })
  it('is hard to reach and not out of reach', () => {
    const all = Array.from({ length: 12 }, (_, i) => coachLife(player(700 + i, 'football', i % 2 ? 'QB' : 'DB', i % 3 ? 0 : 7)).career.coach!)
    const heads = all.flatMap(c => c.seasons.filter(s => s.level === 4))
    const { w, l } = recordOf(heads)
    expect(all.filter(c => c.seasons.some(s => s.level === 4)).length).toBeGreaterThan(7)
    expect(w / (w + l)).toBeGreaterThan(0.5)
    expect(w / (w + l)).toBeLessThan(0.75)
    expect(all.filter(c => c.hall === 'in').length).toBeLessThan(9)
  })
})

describe('coaches from old saves', () => {
  it('keep their job, their pay and the years they put in', () => {
    const old = JSON.parse(readFileSync('tests/fixtures/save-v26.json', 'utf8')).life
    for (const [was, now] of [[0, 0], [1, 1], [2, 3], [3, 4]]) for (const pos of ['DB', null]) {
      const raw = structuredClone(old)
      raw.pending = []
      raw.sport.seasons = pos ? [{ age: 21, at: 'college', team: 'Purdue University', sport: 'football', pos, role: 'starter', line: '', record: '7-5', awards: [] }] : []
      Object.assign(raw.career.job, { careerId: 'coaching', level: was, title: 'Head coach', employer: 'the Dallas Cowboys', pool: 'pro_team', pay: 640000, years: 3, yearsAtLevel: 3 })
      delete raw.career.job.firm
      raw.career.exp.sports = 14
      const life = upgrade(raw)
      expect(life.career.job).toMatchObject({ careerId: 'coaching', level: now, pay: 640000, employer: 'the Dallas Cowboys' })
      const next = step(life, { t: 'age' })
      expect(next.error).toBeUndefined()
      expect(next.state.career.coach!.seasons.length).toBe(1)
      expect(next.state.career.coach!.craft).toBeGreaterThan(40)
    }
  })
})
