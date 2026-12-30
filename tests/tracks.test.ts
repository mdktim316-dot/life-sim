import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { AERO, EVENTS, TRACKING, TRACKS, careerById, trackById, type Track } from '../src/engine/data'
import { meets } from '../src/engine/cond'
import { entryStanding, promotionStanding } from '../src/engine/standing'
import { advanceYear } from '../src/engine/advance'
import { resolveEvent } from '../src/engine/systems/events'
import { payBand } from '../src/engine/systems/career'
import { exits, familyOf, fullTitle, lineMoves, moveCost, payAfter, pickTrack, switchLine, trackLoad, trackOf, trackStanding, trackYears, tracksFor } from '../src/engine/systems/tracks'
import { aeroLoad, joinAero } from '../src/engine/careers/aero'
import { resultOf, settingLine } from '../src/engine/result'
import { babySetup, worker } from './helpers'

/** Someone good at the job this specialty belongs to, with the years it asks for. */
function able(t: Track, careerId = t.careers[0], level = Math.min(1, careerById(careerId).levels.length - 1)): Life {
  const life = worker({ careerId, level, perf: 82 })
  const c = life.career
  life.age = life.turn = 36
  for (const k of ['smarts', 'health', 'reputation', 'happiness'] as const) life.stats[k] = 82
  life.stats.stress = 35
  c.exp = { [familyOf(t).group]: 8, [careerById(careerId).group]: 8 }
  c.hard = { ...c.exp }
  c.expYears = 10
  c.licenses = ['cpa', 'physician', 'attorney', 'nurse', 'nurse_practitioner', 'journeyman', 'master_electrician', 'commercial_pilot', 'pe']
  life.edu.network = 80
  life.edu.degrees[0].gpa = 3.8
  if (t.base) c.job!.specialty = life.edu.specialty = t.base[0]
  if (careerId.startsWith('aerospace')) Object.assign(c.job!, { pool: 'aero_defense', employer: 'Lockheed Martin' }), joinAero(life, null, true)
  c.job!.pay = Math.round(payBand(life, careerId, level, life.city, c.job!.specialty)[1])
  return life
}

describe('specialties', () => {
  it('can every one be picked by someone who meets the list, and does what it says', () => {
    for (const t of TRACKS.filter(x => !x.hide)) for (const careerId of t.careers) {
      const life = able(t, careerId)
      expect(trackStanding(life, t).status, `${t.id} in ${careerId}`).toBe('ready')
      const before = life.career.job!.pay
      const asked = payAfter(life, t)
      expect(pickTrack(life, t.id), t.id).toBeNull()
      expect(life.career.job!.pay, t.id).toBe(asked)
      if (t.fellow) {
        expect(life.career.training?.left, t.id).toBe(t.fellow)
        expect(life.career.job!.pay).toBeLessThan(before)
      } else {
        expect(trackOf(life)?.id).toBe(t.id)
        expect(trackLoad(life)).toEqual({ hours: t.hours + aeroLoad(life).hours, stress: t.stress + aeroLoad(life).stress })
        expect(fullTitle(life)).toContain(t.title ?? t.tag)
      }
    }
  })
  it('keeps one that moved into its own career for the people who already have it', () => {
    const old = TRACKS.filter(t => t.hide)
    expect(old.map(t => t.id)).toEqual(['aerospace'])
    const life = able(old[0])
    expect(tracksFor(life)).not.toContain(old[0])
    life.career.track = 'aerospace'
    expect(tracksFor(life)).toContain(old[0])
  })
  it('pays a doctor less during a fellowship and more after it', () => {
    for (const t of TRACKS.filter(x => x.fellow && x.pay > 1.05)) {
      const life = able(t)
      const before = life.career.job!.pay
      pickTrack(life, t.id)
      for (let i = 0; i < t.fellow!; i++) { life.pending = []; advanceYear(life); if (life.dead) break }
      if (life.dead) continue
      expect(life.career.training, t.id).toBeNull()
      expect(life.career.job!.title, t.id).toBe(t.title)
      expect(life.career.job!.pay, t.id).toBeGreaterThan(before)
      expect(trackYears(life, t.id)).toBeGreaterThan(0)
    }
  })
  it('lets you change early for free, and costs time and then a level later', () => {
    const [from, to] = [trackById('salt'), trackById('intl_tax')]
    const far = TRACKS.find(t => t.careers.includes('public_tax') && t.id !== 'salt' && !t.near.includes('salt') && !from.near.includes(t.id))!
    const at = (years: number, target = far) => { const life = able(target, 'public_tax', 2); life.career.track = 'salt'; life.career.trackYears = { salt: years }; return life }
    expect(moveCost(at(1), far).kind).toBe('easy')
    expect(moveCost(at(4), far).kind).toBe('late')
    expect(moveCost(at(7), far).kind).toBe('step')
    const life = at(7)
    life.career.job!.yearsAtLevel = 3
    pickTrack(life, far.id)
    expect(life.career.job!.level).toBe(1)
    expect(life.career.job!.yearsAtLevel).toBe(0)
    if (from.near.includes(to.id)) expect(moveCost(at(7, to), to).kind).toBe('near')
    // Coming back to something you know is quick
    const back = at(4)
    back.career.trackYears[far.id] = 3
    expect(moveCost(back, far).kind).toBe('back')
  })
  it('opens the doors it lists once the years are in', () => {
    for (const t of TRACKS) {
      const life = able(t)
      life.money.cash = 3e6
      life.credit = 800
      life.career.exp = { [familyOf(t).group]: 3 }
      life.career.trackYears = { [t.id]: 1 }
      life.career.track = t.id
      for (const x of t.exits) {
        const def = careerById(x.to)
        life.career.trackYears[t.id] = 0
        expect(exits(life, t).find(y => y.career === x.to && y.level === x.level)!.standing.status, `${t.id} to ${x.to} too early`).toBe('no')
        life.career.trackYears[t.id] = x.years
        if (x.to === 'pilot' || x.to === 'big_law') life.stats.reputation = 85
        expect(entryStanding(life, def, x.level).status, `${t.id} to ${x.to} ${x.level}`).toBe('ready')
      }
    }
  })
  it('moves between tax, audit and advisory, free when you are new', () => {
    const life = able(trackById('salt'), 'public_tax', 1)
    life.career.exp = { accounting: 2 }
    life.career.job!.years = 2
    const moves = lineMoves(life)
    expect(moves.map(m => m.careerId).sort()).toEqual(['public_advisory', 'public_audit'])
    expect(moves.every(m => !m.down)).toBe(true)
    expect(switchLine(life, 'public_audit')).toBeNull()
    expect(life.career.job!.careerId).toBe('public_audit')
    expect(life.career.job!.title).toBe('Senior audit associate')
    expect(switchLine(life, 'public_tax')).toMatch(/already moved/)
    const old = able(trackById('salt'), 'public_tax', 3)
    old.career.job!.years = 8
    expect(lineMoves(old).every(m => m.down)).toBe(true)
  })
  it('asks once the years are there, and stops asking after two times', () => {
    const life = worker({ careerId: 'public_tax', perf: 60 })
    let asked = 0
    for (let i = 0; i < 16 && !life.dead; i++) {
      life.career.effort = 'mid'
      advanceYear(life)
      asked += life.pending.filter(p => p.kind === 'track').length
      life.pending = []
      if (!life.career.job) life.career.job = worker({ careerId: 'public_tax' }).career.job
    }
    expect(asked).toBeGreaterThan(0)
    expect(asked).toBeLessThanOrEqual(2)
  })
  it('answers every move with a pop-up that says why', () => {
    const life = able(trackById('salt'), 'public_tax', 1)
    life.career.job!.years = 3
    const show = (action: Parameters<typeof step>[1], from = life) => { const next = step(from, action); return { next: next.state, r: resultOf(from, next.state, action), line: settingLine(next.state, action) } }
    const first = show({ t: 'track', id: 'salt' })
    expect(first.r!.title).toContain('State and local tax')
    expect(first.r!.story.length).toBeGreaterThan(0)
    const none = show({ t: 'track', id: null }, first.next)
    expect(none.r!.title).toContain('generalist')
    const side = show({ t: 'line', careerId: 'public_audit' })
    expect(side.r!.title).toContain('audit')
    const doctor = able(trackById('neonatal'))
    expect(show({ t: 'track', id: 'neonatal' }, doctor).r!.why).toContain('years at')
  })
  it('gives every specialty at least two decisions of its own', () => {
    for (const t of TRACKS) expect(EVENTS.filter(e => e.when.track?.includes(t.id)).length, t.id).toBeGreaterThanOrEqual(2)
  })
  it('can play every specialty event through every choice', () => {
    for (const e of EVENTS.filter(x => x.when.track)) for (const [i] of (e.choices ?? []).entries()) for (const tid of e.when.track!.slice(0, 2)) {
      const life = able(trackById(tid))
      life.career.track = tid
      life.career.job!.years = 9
      life.career.trackYears[tid] = 4
      const a = e.when.aero
      const p = life.career.aero?.program
      if (p && a) Object.assign(p, { stage: a.stage ? AERO.stages.findIndex(s => s.id === a.stage![0]) : p.stage, build: a.build?.[0] ?? p.build })
      if (e.when.economy) life.world.phase = e.when.economy[0] as Life['world']['phase']
      for (const [k, r] of Object.entries(e.when.stats ?? {})) life.stats[k as 'stress'] = Math.max(life.stats[k as 'stress'], r![0])
      expect(meets(life, e.when), `${e.id} for ${tid}`).toBe(true)
      resolveEvent(life, e.id, String(i), { client: 'X', friend: 'Y', boss: 'Z', then: '30', coworker: 'W', fictional: 'V' })
      expect(life.log.at(-1)!.text.length).toBeGreaterThan(5)
      for (const n of [life.money.cash, life.career.perf, life.stats.stress, life.career.job?.pay ?? 0]) expect(Number.isFinite(n)).toBe(true)
    }
  })
  it('keeps the years when a new job uses the same specialty, and remembers them when it does not', () => {
    const life = able(trackById('forensic'), 'public_audit', 1)
    pickTrack(life, 'forensic')
    life.career.trackYears.forensic = 4
    switchLine(life, 'public_advisory')
    life.career.job!.years = 2
    expect(trackOf(life)?.id ?? 'forensic').toBe('forensic')
    life.career.job!.careerId = 'retail'
    expect(trackOf(life)).toBeNull()
    expect(trackYears(life, 'forensic')).toBe(4)
    expect(promotionStanding(life)).toBeTruthy()
  })
  it('starts nobody off with one', () => {
    const life = newLife(babySetup(), 3)
    expect([life.career.track, life.career.training, life.career.trackYears]).toEqual([null, null, {}])
    expect(TRACKING.pivot.ramp.at(-1)).toBe(1)
  })
})
