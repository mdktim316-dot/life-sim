import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SPORTS } from '../src/engine/data'
import { newLife, perform, randomSetup, step, SAVE_VERSION, type Action, type Life } from '../src/engine'
import type { SportId } from '../src/engine/types'
import { currentGpa } from '../src/engine/cond'
import { athletic, ceiling, depth, levelOf, offers, pickFor, roleFor, skillNext, skillOf, sportsFor, starsOf, talentOf, tryStanding, yearsOfBall } from '../src/engine/systems/sport'
import { freeHours } from '../src/engine/systems/time'
import { gradeTarget } from '../src/engine/systems/school'
import { unpack } from '../src/save/format'
import { playSport } from '../sim/sports'

const open = (life: Life) => { for (let i = 0; life.pending.length && i < 40; i++) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }) }
const to = (life: Life, age: number) => { for (let i = 0; life.age < age && !life.dead && i < 300; i++) { open(life); perform(life, { t: 'age' }) } open(life); return life }
const boy = (seed: number, age: number) => to(newLife({ ...randomSetup(seed), pronoun: 'he' }, seed), age)
const girl = (seed: number, age: number) => to(newLife({ ...randomSetup(seed), pronoun: 'she' }, seed), age)
const spots = (life: Life, sport: SportId) => SPORTS.sports[sport].positions.filter(p => tryStanding(life, sport, p.id).status === 'ready')

describe('school teams', () => {
  it('has football and basketball for boys, and basketball for girls', () => {
    expect(sportsFor(boy(3, 12))).toEqual(['football', 'basketball'])
    const g = girl(3, 12)
    expect(sportsFor(g)).toEqual(['basketball'])
    expect(perform(g, { t: 'tryout', sport: 'football', pos: 'QB' })).toMatch(/not open/)
    expect(perform(boy(3, 8), { t: 'tryout', sport: 'football', pos: 'QB' })).toMatch(/middle school/)
  })
  it('always takes somebody who meets everything on the list', () => {
    let made = 0
    for (let seed = 1; seed <= 25; seed++) for (const age of [12, 15]) {
      const life = boy(seed, age)
      for (const sport of ['football', 'basketball'] as const) for (const p of spots(life, sport)) {
        const next = step(life, { t: 'tryout', sport, pos: p.id })
        expect(next.error).toBeFalsy()
        expect(next.state.sport.team?.pos).toBe(p.id)
        made++
      }
    }
    expect(made).toBeGreaterThan(100)
  })
  it('says what you missed, once a year, and training gets you closer', () => {
    const life = boy(5, 15)
    life.sport.skill.football = 0
    life.sport.fit = 0
    life.stats.health = 20
    const s = tryStanding(life, 'football', 'WR')
    expect(s.status).toBe('no')
    expect(perform(life, { t: 'tryout', sport: 'football', pos: 'WR' })).toBeNull()
    expect(life.sport.team).toBeNull()
    expect(life.log.at(-1)!.text).toMatch(/needed, (you|I) have/)
    expect(perform(life, { t: 'tryout', sport: 'football', pos: 'K' })).toMatch(/once a year/)
    const before = skillOf(life, 'football')
    expect(perform(life, { t: 'drill', sport: 'football' })).toBeNull()
    expect(skillOf(life, 'football')).toBeGreaterThan(before)
    expect(perform(life, { t: 'drill', sport: 'football' })).toMatch(/already/)
  })
  it('pays more for more work, and takes more for it', () => {
    const life = playSport(39, 'basketball', false, 'hard', 16)
    const at = (work: 'coast' | 'practice' | 'hard') => ({ skill: skillNext(life, { work }), free: freeHours(life, { work }), gpa: gradeTarget(life, { work }) })
    const [a, b, c] = [at('coast'), at('practice'), at('hard')]
    expect(b.skill).toBeGreaterThan(a.skill)
    expect(c.skill).toBeGreaterThan(b.skill)
    expect(c.free).toBeLessThan(a.free)
    expect(c.gpa).toBeLessThan(a.gpa)
    expect(ceiling(life, { work: 'hard', extras: ['weights', 'film', 'camp'] })).toBeGreaterThan(ceiling(life, { work: 'hard', extras: [] }) + 9)
  })
  it('keeps talent fixed and moves Athletic with age, health and training', () => {
    const life = boy(9, 17)
    const born = talentOf(life)
    expect(athletic(life, 90)).toBeGreaterThan(athletic(life, 10) + 20)
    to(life, 30)
    expect(talentOf(life)).toBe(born)
    const now = athletic(life)
    life.age = 60
    expect(athletic(life)).toBeLessThan(now * 0.75)
  })
  it('sits you when your grades fall under the line, and says so', () => {
    const life = playSport(39, 'basketball', false, 'hard', 16)
    life.edu.k12!.gpaSum = 1.2 * life.edu.k12!.gpaYears
    life.edu.study = 'slack'
    perform(life, { t: 'teamWork', value: 'hard' })
    life.edu.k12!.gpaSum = 0.8 * life.edu.k12!.gpaYears
    perform(life, { t: 'age' })
    expect(currentGpa(life)).toBeLessThan(2)
    expect(life.sport.seasons.at(-1)).toMatchObject({ line: '', awards: [] })
    expect(life.log.some(e => /ineligible|under the/.test(e.text))).toBe(true)
  })
  it('gives every season a record, a role and stats for the position', () => {
    for (const p of SPORTS.sports.football.positions) {
      const life = playSport(39, 'football', false, 'max', 16)
      life.sport.team!.pos = p.id
      perform(life, { t: 'age' })
      const s = life.sport.seasons.at(-1)!
      expect(s.pos).toBe(p.id)
      expect(s.record).toMatch(/^\d+-\d+$/)
      if (s.role !== 'bench' && s.line) expect(s.line).toContain(p.stats[0][0])
    }
  })
  it('puts you on the depth chart where your skill says', () => {
    const life = playSport(39, 'football', false, 'max', 21)
    const list = depth(life)
    expect(list.filter(d => d.me)).toHaveLength(1)
    expect([...list].sort((a, b) => b.skill - a.skill).map(d => d.skill)).toEqual(list.map(d => d.skill))
    const bars = levelOf(life)!.bars
    if (skillOf(life, 'football') >= bars[1]) expect(list[0].me).toBe(true)
    expect(roleFor(life, bars[3], bars)).toBe('star')
    expect(roleFor(life, bars[0] - 1, bars)).toBe('bench')
  })
})

describe('recruiting', () => {
  it('moves your stars once a year and says why', () => {
    for (const seed of [39, 73, 90]) {
      const life = playSport(seed, 'basketball', false, 'max', 18)
      const moves = life.log.filter(e => /^Recruiting:/.test(e.text))
      expect(moves.length).toBeGreaterThan(0)
      for (const m of moves) expect(m.text).toMatch(/from .* to .*star.*\. \w/)
    }
  })
  it('makes better offers to better players, and the same ones when you look twice', () => {
    const life = playSport(39, 'football', false, 'max', 17)
    expect(offers(life)).toEqual(offers(life))
    const value = (rating: number) => { life.sport.rating = rating; return offers(life).reduce((a, o) => a + o.share, 0) }
    const list = [50, 60, 70, 80, 95].map(value)
    expect([...list].sort((a, b) => a - b)).toEqual(list)
    expect(list[4]).toBeGreaterThan(list[1])
    life.sport.rating = 95
    expect(offers(life).some(o => o.tier === 1 && o.aid === 'full')).toBe(true)
  })
  it('takes a promise at 16, keeps it on top at graduation, and pays the bill', () => {
    const life = playSport(39, 'football', false, 'max', 17)
    const o = offers(life).find(x => x.aid === 'full' && x.standing.status === 'ready')!
    expect(perform(life, { t: 'sign', school: o.school.name })).toBeNull()
    expect(life.sport.commit).toBe(o.school.name)
    perform(life, { t: 'age' })
    while (life.pending.length && life.pending[0].kind !== 'path') perform(life, { t: 'choose', option: life.pending[0].options.find(x => !x.disabled)!.id })
    expect(life.pending[0].options[0].id).toBe(`sign:${o.school.name}`)
    expect(perform(life, { t: 'choose', option: `sign:${o.school.name}` })).toBeNull()
    expect(life.edu.current).toMatchObject({ schoolName: o.school.name, yearlyCost: 0, familyShare: 0 })
    expect(life.sport.team).toMatchObject({ at: 'college', name: o.school.name, share: 1, coach: o.coach })
    open(life)
    expect(perform(life, { t: 'quitTeam' })).toBeNull()
    expect(life.edu.current!.yearlyCost).toBeGreaterThan(500)
  })
  it('turns down somebody without the grades, and tells them the number', () => {
    const life = playSport(39, 'football', false, 'max', 17)
    life.edu.k12!.gpaSum = 1.9 * life.edu.k12!.gpaYears
    const o = offers(life)[0]
    expect(perform(life, { t: 'sign', school: o.school.name })).toMatch(/GPA .* needed, you have/)
  })
})

describe('college ball', () => {
  it('lets you move through the portal with your credits, and starts you over on the depth chart', () => {
    const life = playSport(39, 'football', false, 'max', 20)
    const credits = life.edu.credits
    const list = offers(life)
    expect(list.length).toBeGreaterThan(0)
    expect(list.every(o => o.school.name !== life.edu.current!.schoolName)).toBe(true)
    const used = life.sport.used
    const o = list.find(x => x.standing.status === 'ready')!
    expect(perform(life, { t: 'sign', school: o.school.name })).toBeNull()
    expect(life.edu.current).toMatchObject({ schoolName: o.school.name, credits: Math.min(90, credits) })
    expect(life.sport.team).toMatchObject({ name: o.school.name, years: 0 })
    expect(life.sport.used).toBe(used)
  })
  it('gives five seasons at most and closes at 24', () => {
    for (const seed of [39, 5, 90]) {
      const life = playSport(seed, 'basketball', false, 'max', 21)
      if (life.sport.team?.at !== 'college') continue
      for (let i = 0; i < 12 && life.sport.team; i++) { open(life); perform(life, { t: 'stayOn', value: true }); perform(life, { t: 'age' }) }
      expect(life.sport.seasons.filter(s => s.at === 'college').length).toBeLessThanOrEqual(5)
      expect(life.sport.seasons.filter(s => s.at === 'college').length).toBeGreaterThanOrEqual(4)
      expect(life.sport.team).toBeNull()
    }
    const old = boy(4, 25)
    expect(yearsOfBall(old)).toBe(0)
  })
  it('projects better players earlier', () => {
    for (const league of ['nfl', 'nba', 'wnba'] as const) {
      const picks = [60, 80, 85, 90, 95, 99].map(s => pickFor(league, s) ?? 999)
      expect([...picks].sort((a, b) => b - a)).toEqual(picks)
      expect(picks[0]).toBe(999)
      expect(picks[5]).toBe(1)
    }
  })
  it('puts most hard workers on a college team, and not many casual players on scholarship', () => {
    let hard = 0, casual = 0
    for (let i = 0; i < 24; i++) {
      const c = playSport(i * 17 + 5, 'basketball', i % 2 === 1, 'casual', 17)
      if (c.sport.team && offers(c).some(o => o.aid === 'full')) casual++
      const h = playSport(i * 17 + 5, 'basketball', i % 2 === 1, 'hard', 17)
      if (h.sport.team && offers(h).some(o => o.aid !== 'walk')) hard++
    }
    expect(hard).toBeGreaterThan(17)
    expect(casual).toBeLessThan(5)
  })
})

describe('old saves and replays', () => {
  it('moves somebody on the old school team onto a real one', () => {
    const old = JSON.parse(readFileSync('tests/fixtures/save-v19.json', 'utf8'))
    const life = boy(8, 15) as Life
    const file = { ...old, life: { ...JSON.parse(JSON.stringify(life)), saveVersion: 19, sport: undefined } }
    file.life.edu.club = 'sports'
    file.life.edu.clubYears = 3
    const now = unpack(JSON.stringify(file))
    expect(now.saveVersion).toBe(SAVE_VERSION)
    expect(now.edu.club).toBeNull()
    expect(now.sport.team).toMatchObject({ at: 'high', name: now.edu.k12!.name })
    expect(perform(now, { t: 'age' })).toBeNull()
    expect(now.sport.seasons).toHaveLength(1)
  })
  it('plays out the same way twice, as plain JSON', () => {
    const a = playSport(77, 'football', false, 'max', 22)
    const b = playSport(77, 'football', false, 'max', 22)
    expect(a.sport).toEqual(b.sport)
    expect(JSON.parse(JSON.stringify(a))).toEqual(a)
    let replay = newLife(a.setup, a.seed)
    for (const act of [] as Action[]) replay = step(replay, act).state
    expect(starsOf(a.sport.rating)).toBeLessThanOrEqual(5)
  })
})
