import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { EVENTS, PATHS, PROS, SPECIAL } from '../src/engine/data'
import { SAVE_VERSION, newLife, perform, randomSetup, step, type Life } from '../src/engine'
import { Rng, hash } from '../src/engine/rng'
import type { League, Pro } from '../src/engine/types'
import { active, askTrade, bids, canDraft, draftStanding, feeOf, habitGoal, minPay, payNow, playing, primeOf, proCeiling, proNext, proSkill, proStep, roadStanding, rookieDeal, rulesOf, slipOf, worth, yearsLeftOn, type DraftNight } from '../src/engine/systems/pro'
import { pickFor, stockOf, talentOf } from '../src/engine/systems/sport'
import { unpack } from '../src/save/format'
import { check } from '../sim/bots'
import { playSport } from '../sim/sports'
import { moves } from './mash'

const open = (life: Life) => { for (let i = 0; life.pending.length && i < 40; i++) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }) }
const to = (life: Life, age: number) => { for (let i = 0; life.age < age && !life.dead && i < 300; i++) { open(life); perform(life, { t: 'age' }) } open(life); return life }
/** Lives that worked for it, stopped the first time something is true. Shared, because growing one takes a moment. */
const kept = new Map<string, Life | null>()
function life(seed: number, sport: 'football' | 'basketball', she: boolean, until: number, test: (l: Life) => boolean, name: string): Life {
  const key = `${seed}${sport}${she}${name}`
  if (!kept.has(key)) {
    let hit: Life | null = null
    playSport(seed, sport, she, 'max', until, l => { if (!hit && test(l)) hit = structuredClone(l) }, 'plain')
    kept.set(key, hit)
  }
  const found = kept.get(key)
  if (!found) throw new Error(`no life for ${key}`)
  return structuredClone(found)
}
const ready = (seed = 39) => life(seed, 'football', false, 24, l => canDraft(l) && !!l.sport.team, 'ready')
const pro = (seed = 39) => life(seed, 'football', false, 27, l => l.sport.pro?.at === 'team' && l.sport.pro.seasons >= 2, 'pro')
const hoops = (seed = 39) => life(seed, 'basketball', false, 27, l => l.sport.pro?.at === 'team' && l.sport.pro.seasons >= 2, 'hoops')
const her = (seed = 39) => life(seed, 'basketball', true, 27, l => l.sport.pro?.at === 'team' && l.sport.pro.seasons >= 1, 'her')

describe('getting to the pros', () => {
  it('uses the real rules for who can enter, and says so', () => {
    const l = ready()
    expect(l.age).toBeGreaterThanOrEqual(21)
    l.age = 19
    const young = draftStanding(l)
    expect(young.status).toBe('no')
    expect(young.needs.some(n => !n.ok)).toBe(true)
    expect(perform(l, { t: 'enterDraft' })).toBeTruthy()
    // One and done is a basketball rule
    const b = life(39, 'basketball', false, 24, x => x.age >= 19 && x.sport.team?.at === 'college', 'freshman')
    b.age = 19
    expect(draftStanding(b).status).toBe('ready')
    const w = life(39, 'basketball', true, 24, x => x.sport.team?.at === 'college', 'her-freshman')
    w.age = 19
    expect(draftStanding(w).status).toBe('no')
  })
  it('keeps the NFL for men and sends women to the WNBA', () => {
    expect(roadStanding(her()).league).toBe('wnba')
    expect(roadStanding(hoops()).league).toBe('nba')
    expect(PROS.leagues.nfl && her().sport.pro!.league).toBe('wnba')
  })
  it('always shows a child the whole road', () => {
    const kid = to(newLife({ ...randomSetup(4), pronoun: 'he' }, 4), 8)
    const road = roadStanding(kid)
    expect(road.open).toBe(true)
    expect(road.standing.needs.length).toBe(4)
    expect(road.standing.status).toBe('no')
  })
  it('makes a night of the draft: a projection, a wait, then a pick with a contract', () => {
    const l = ready()
    const guess = pickFor('nfl', stockOf(l))
    expect(perform(l, { t: 'enterDraft' })).toBeNull()
    expect(l.edu.current).toBeNull()
    const card = l.pending[0]
    expect(card.kind).toBe('draft')
    const night = card.data!.night as unknown as DraftNight
    expect(night.proj).toBe(guess)
    if (night.pick) {
      expect(night.total).toBeGreaterThan(0)
      expect(perform(l, { t: 'choose', option: 'sign' })).toBeNull()
      expect(l.sport.pro!.pick).toBe(night.pick)
      expect(l.career.job!.employer).toContain(night.team)
      expect(l.career.job!.pay).toBe(night.first)
    }
    expect(playing(l)).toBe(true)
  })
  it('gives an undrafted player somewhere else to go', () => {
    const l = ready()
    l.sport.skill[l.sport.team!.sport] = 62
    perform(l, { t: 'enterDraft' })
    const card = l.pending[0]
    expect((card.data!.night as unknown as DraftNight).pick).toBeNull()
    expect(card.options.length).toBeGreaterThan(1)
    expect(card.options.some(o => o.id === 'quit')).toBe(true)
    perform(l, { t: 'choose', option: card.options[0].id })
    expect(card.options[0].id).not.toBe('quit')
    expect(active(l)).toBe(true)
  })
  it('finds a spot for a hard worker with almost no talent', () => {
    for (const seed of [413, 651]) {
      const l = playSport(seed, 'basketball', false, 'hard', 31)
      expect(talentOf(l)).toBeLessThan(20)
      expect(l.sport.pro!.seasons).toBeGreaterThan(0)
    }
  })
  it('takes everybody who starts early, works hard and meets the bars', () => {
    for (const [sport, she] of [['football', false], ['basketball', false], ['basketball', true]] as const) for (const seed of [5, 22, 56]) {
      const l = playSport(seed, sport, she, 'hard', 30, undefined, 'plain')
      if (l.dead) continue
      expect(l.sport.pro?.seasons ?? 0, `${seed} ${sport} ${she}`).toBeGreaterThan(0)
    }
  })
})

describe('contracts', () => {
  it('pays rookies by pick, and never under the minimum', () => {
    for (const league of ['nfl', 'nba', 'wnba'] as League[]) {
      const rows = PROS.leagues[league].rookie.picks
      const last = rows.at(-1)![0]
      const pay = [1, Math.ceil(last / 2), last].map(p => rookieDeal(league, p).pays[0])
      expect(pay[0]).toBeGreaterThan(pay[1])
      expect(pay[1]).toBeGreaterThanOrEqual(pay[2])
      for (let p = 1; p <= last; p += 3) for (const [i, n] of rookieDeal(league, p).pays.entries()) expect(n, `${league} ${p} ${i}`).toBeGreaterThanOrEqual(minPay(league, i) * 0.99)
    }
  })
  it('takes the agent out of the pay, and nothing out when there is no agent', () => {
    const l = pro()
    perform(l, { t: 'agent', id: 'big' })
    expect(feeOf(l.sport.pro!)).toBeGreaterThan(0)
    expect(feeOf(l.sport.pro!)).toBeLessThanOrEqual(0.04)
    perform(l, { t: 'agent', id: 'self' })
    expect(feeOf(l.sport.pro!)).toBe(0)
  })
  it('pays a better player more', () => {
    const l = pro()
    const at = (n: number) => worth(l, n)
    expect(at(92)).toBeGreaterThan(at(85))
    expect(at(85)).toBeGreaterThan(at(74))
    expect(at(74)).toBeGreaterThanOrEqual(minPay('nfl', l.sport.pro!.seasons))
  })
  it('opens the market when a deal runs out, and one tap signs', () => {
    const l = hoops()
    const p = l.sport.pro!
    p.deal!.n = p.deal!.pays.length - 1
    perform(l, { t: 'age' })
    const i = l.pending.findIndex(c => c.kind === 'market')
    expect(i).toBeGreaterThanOrEqual(0)
    while (l.pending[0].kind !== 'market') perform(l, { t: 'choose', option: l.pending[0].options.find(o => !o.disabled)!.id })
    const list = bids(l)
    expect(list.length).toBeGreaterThan(0)
    const option = l.pending[0].options[0]
    expect(perform(l, { t: 'choose', option: option.id })).toBeNull()
    expect(l.sport.pro!.deal!.n).toBe(0)
    expect(l.career.job?.pay).toBe(payNow(l.sport.pro!))
  })
  it('keeps you to your contract', () => {
    const l = pro()
    for (const a of [{ t: 'startCareer', careerId: 'cleaning' }, { t: 'recruiter', want: 'pay' }, { t: 'partJob', id: 'grocery' }] as const) expect(perform(l, a as never), a.t).toBeTruthy()
    const pay = l.career.job!.pay
    expect(perform(l, { t: 'askRaise' })).toBeTruthy()
    expect(l.career.job!.pay).toBe(pay)
    // You can still live where you like
    const employer = l.career.job!.employer
    perform(l, { t: 'move', city: l.city === 'denver' ? 'toledo' : 'denver' })
    expect(l.career.job!.employer).toBe(employer)
  })
  it('lets you ask for a trade once, and only with time left on the deal', () => {
    const l = pro()
    l.sport.pro!.deal!.n = 0
    expect(yearsLeftOn(l.sport.pro!)).toBeGreaterThan(1)
    expect(askTrade(l)).toBeNull()
    expect(askTrade(l)).toBeTruthy()
  })
})

describe('the work', () => {
  it('gets better with work, peaks, and slips by position', () => {
    const l = pro()
    const p = l.sport.pro!
    expect(proNext(l, { work: 'hard' })).toBeGreaterThan(proNext(l, { work: 'coast' }))
    expect(proCeiling(l, { focus: ['skills', 'film'] })).toBeGreaterThan(proCeiling(l, { focus: [] }))
    const best = (pos: string) => { p.pos = pos; return primeOf(l, 0) }
    expect(best('QB')).toBeGreaterThan(best('RB'))
    expect(best('K')).toBeGreaterThan(best('QB'))
    p.pos = 'RB'
    expect(slipOf(l, 34, 0)).toBeGreaterThan(slipOf(l, 29, 0))
    // Wear brings it on sooner
    expect(primeOf(l, 60)).toBeLessThan(primeOf(l, 0))
  })
  it('gives you the spot when you meet the bar', () => {
    const l = pro()
    const p = l.sport.pro!
    p.role = 'bench'
    l.sport.skill[p.sport] = rulesOf(p.league).bars[1] + 1
    expect(proStep(l)!.needs.every(n => n.ok)).toBe(true)
    l.sport.work = 'hard'
    l.stats.health = 95
    p.deal!.n = 0
    perform(l, { t: 'age' })
    open(l)
    if (l.sport.pro!.at === 'team') expect(['rotation', 'starter', 'captain', 'star']).toContain(l.sport.pro!.role)
  })
  it('takes two things a summer, and winter ball is for the WNBA', () => {
    const l = pro()
    l.sport.pro!.focus = []
    expect(perform(l, { t: 'proFocus', id: 'skills', on: true })).toBeNull()
    expect(perform(l, { t: 'proFocus', id: 'rest', on: true })).toBeNull()
    expect(perform(l, { t: 'proFocus', id: 'film', on: true })).toMatch(/two/)
    expect(perform(l, { t: 'winter', value: true })).toBeTruthy()
    expect(perform(her(), { t: 'winter', value: true })).toBeNull()
  })
  it('never ends a career early out of nowhere', () => {
    for (const seed of [5, 22, 39, 56, 73, 90]) {
      const l = playSport(seed, 'football', false, 'hard', 34, undefined, 'plain')
      const p = l.sport.pro
      if (!p || l.dead) continue
      const hurt = l.log.find(e => /career|for good/i.test(e.text) && /injur|knee|neck|back/i.test(e.text))
      if (hurt && p.at === 'done') expect(p.seasons >= 8 || p.left! >= 31, `${seed}`).toBe(true)
    }
  })
})

describe('the money', () => {
  it('turns into habits that outlast the pay', () => {
    const l = pro()
    expect(habitGoal(l, 'star')).toBeGreaterThan(habitGoal(l, 'steady') * 2)
    expect(habitGoal(l, 'steady')).toBeGreaterThan(habitGoal(l, 'saver') * 2)
    const p = l.sport.pro!
    p.habit = 2_000_000
    perform(l, { t: 'hangUp' })
    open(l)
    const was = l.sport.pro!.habit
    expect(was).toBeGreaterThan(1_000_000)
    l.money.cash = 9_000_000
    perform(l, { t: 'age' })
    expect(l.sport.pro!.habit).toBeLessThan(was)
    expect(l.sport.pro!.habit).toBeGreaterThan(was * 0.5)
  })
  it('can be lost, and can be saved', () => {
    const end = (cut: boolean) => {
      const l = pro()
      l.sport.pro!.habit = 3_000_000
      l.money.cash = 6_000_000
      l.money.brokerage = 0
      perform(l, { t: 'hangUp' })
      open(l)
      if (cut) expect(perform(l, { t: 'cutBack' })).toBeNull()
      for (let i = 0; i < 5; i++) { open(l); perform(l, { t: 'age' }) }
      return 'pro_broke' in l.memory.flags
    }
    expect(end(false)).toBe(true)
    expect(end(true)).toBe(false)
  })
  it('lets you tell the family it has to stop', () => {
    const l = pro()
    l.sport.pro!.kin = 80000
    const mom = l.people.find(x => x.role === 'mother' && x.alive)
    const rel = mom?.rel ?? 0
    expect(perform(l, { t: 'stopKin' })).toBeNull()
    expect(l.sport.pro!.kin).toBe(0)
    if (mom) expect(l.people.find(x => x.id === mom.id)!.rel).toBeLessThan(rel)
    expect(perform(l, { t: 'stopKin' })).toBeTruthy()
  })
  it('does not let you hire the same crook twice', () => {
    const l = pro()
    expect(perform(l, { t: 'adviser', id: 'friend' })).toBeNull()
    l.memory.flags.fund_gone = l.turn
    l.sport.pro!.who = 'none'
    expect(perform(l, { t: 'adviser', id: 'friend' })).toBeTruthy()
    expect(perform(l, { t: 'adviser', id: 'planner' })).toBeNull()
  })
})

describe('after playing', () => {
  it('opens the next thing: school, coaching, talking about it or something of your own', () => {
    const l = pro()
    expect(perform(l, { t: 'hangUp' })).toBeNull()
    expect(active(l)).toBe(false)
    expect(l.career.job).toBeNull()
    const card = l.pending.find(c => c.kind === 'afterball')!
    expect(card.options.length).toBeGreaterThanOrEqual(3)
    expect(perform(l, { t: 'hangUp' })).toBeTruthy()
  })
  it('keeps the other special careers closed', () => {
    expect(PATHS.special.filter(s => s.open).map(s => s.open)).toEqual(['athlete'])
    expect(SPECIAL.map(c => c.id)).toEqual(['pro_football', 'pro_basketball', 'astronaut'])
  })
})

describe('what holds everywhere', () => {
  it('never puts a real team, league or coach next to a crime', () => {
    const dirty = EVENTS.filter(e => e.topic === 'pro' && /betting|gambl|bottle|failed the test|the fund|14%|suspended/i.test(JSON.stringify(e)))
    expect(dirty.length).toBeGreaterThan(2)
    for (const e of dirty) expect(JSON.stringify(e), e.id).not.toMatch(/\{team\}|\{coach\}/)
  })
  it('plays the same life twice', () => {
    const run = () => JSON.stringify(playSport(22, 'basketball', true, 'max', 26, undefined, 'loose'))
    expect(run()).toBe(run())
  })
  it('stays plain data', () => {
    for (const l of [pro(), hoops(), her()]) expect(JSON.parse(JSON.stringify(l))).toEqual(l)
  })
  it('opens saves from before there were pros', () => {
    const old = unpack(readFileSync('tests/fixtures/save-v20.json', 'utf8'))
    expect(SAVE_VERSION).toBeGreaterThan(20)
    expect(old.sport.pro).toBeNull()
    expect(() => { open(old); perform(old, { t: 'age' }) }).not.toThrow()
  })
  it('survives a player pressing everything', () => {
    for (const [i, start] of [pro(), hoops(), her(), ready()].entries()) {
      const rng = new Rng(hash(`promash|${i}`))
      let l = start
      if (i === 3) perform(l, { t: 'enterDraft' })
      for (let y = 0; y < 14 && !l.dead; y++) {
        for (let g = 0; l.pending.length && g < 40; g++) perform(l, { t: 'choose', option: rng.pick(l.pending[0].options.filter(o => !o.disabled)).id })
        const wild = moves(l, rng, true)
        for (let k = 0; k < 9; k++) {
          perform(l, rng.pick(wild))
          for (let g = 0; l.pending.length && g < 40; g++) perform(l, { t: 'choose', option: rng.pick(l.pending[0].options.filter(o => !o.disabled)).id })
        }
        l = step(l, { t: 'age' }).state
        check(l)
        const p = l.sport.pro as Pro | null
        if (p) for (const n of [p.habit, p.kin, p.wear, p.fans, p.chem, p.earned, p.held]) expect(Number.isFinite(n)).toBe(true)
        if (p && p.at !== 'done') expect(proSkill(l)).toBeLessThanOrEqual(99)
      }
    }
  })
})
