import { describe, expect, it } from 'vitest'
import { AERO, CITIES, EVENTS, MAJORS, NAMES, PICKABLE, TRACKS, careerById } from '../src/engine/data'
import { newLife, perform, type Life } from '../src/engine'
import { aeroMoves, aeroNeeds, aeroRow, aeroTitle, clearCard, clearIssues, clearStanding, employerOf, gateOdds, joinAero, ladderEnd, promoNeeds, titleNote, topStep } from '../src/engine/careers/aero'
import { branches, fieldOf, ladder } from '../src/engine/ladder'
import { payBand } from '../src/engine/systems/career'
import { promotionStanding } from '../src/engine/standing'
import { colleges, internStanding } from '../src/engine/systems/school'
import { clubsOpen } from '../src/engine/systems/school'
import { playLife } from '../sim/bots'
import { worker, sit } from './helpers'

const kinds = ['defense', 'commercial', 'space', 'gov', 'startup'] as const
/** Somebody at a real employer, with the program and the paperwork that come with it */
function engineer(name = 'Lockheed Martin', level = 0, seed = 7): Life {
  const life = worker({ seed: 7 })
  life.seed = seed
  const e = employerOf(name)
  life.edu.degrees = [{ level: 'bachelor', schoolName: 'Purdue University', schoolType: 'out_state', major: 'aerospace_engineering', gpa: 3.5, age: 22 }]
  life.edu.level = 'bachelor'
  life.career.job = { ...life.career.job!, careerId: 'aerospace', level, title: aeroTitle(life, 'aerospace', level, name), employer: name, pool: `aero_${e.kind}`, pay: 120000, years: 4, yearsAtLevel: 4, specialty: null }
  life.career.exp = { aerospace: level * 4 + 2 }
  life.pending = []
  joinAero(life, null, true)
  life.pending = []
  return life
}
/** The first moment in a hardworking life when something is true */
function when(path: 'aerospace' | 'rocketeer', seeds: number[], test: (l: Life) => boolean): Life {
  for (const seed of seeds) {
    const end = playLife(path, 'saver', seed, { drive: 'hard' })
    const life = newLife(end.setup, end.seed)
    for (const a of end.history) { if (perform(life, a)) break; if (test(life)) return life }
  }
  throw new Error('nobody got there')
}

describe('employers', () => {
  it('use their own titles, and Principal means something else at each', () => {
    const l = engineer()
    const at = (name: string) => employerOf(name).titles
    expect(at('Lockheed Martin')).toEqual(['Associate Engineer', 'Engineer', 'Senior Engineer', 'Staff Engineer', 'Senior Staff Engineer', 'Principal Engineer', 'Engineering Fellow', 'Senior Fellow'])
    expect(at('Northrop Grumman').findIndex(t => /^Principal/.test(t))).toBe(2)
    expect(at('SpaceX').slice(0, 3)).toEqual(['Engineer, Level I', 'Engineer, Level II', 'Senior Engineer'])
    expect(at('NASA').join(' ')).toMatch(/GS-7.*GS-15/)
    const note = titleNote(l, { careerId: 'aerospace', level: 2, employer: 'Northrop Grumman', title: at('Northrop Grumman')[2] }, { careerId: 'aerospace', level: 2, employer: 'Lockheed Martin', title: 'Senior Engineer' })
    expect(note).toContain('same step as Senior Engineer at Lockheed Martin')
    expect(note).toContain('At Lockheed Martin it is near the top')
  })
  it('all have a pay row and a city for every step, and pay never goes down as you climb', () => {
    const l = engineer()
    for (const e of AERO.employers) {
      expect(e.cities.length, e.id).toBeGreaterThan(0)
      for (const path of ['aerospace', 'aerospace_mgmt'] as const) for (let i = 1; i <= topStep(e, path); i++) {
        expect(aeroTitle(l, path, i, e.name || 'Halcyre Launch'), e.id).toBeTruthy()
        expect(aeroRow(l, path, i, e.name || 'Halcyre Launch')[1], `${e.id} ${i}`).toBeGreaterThan(aeroRow(l, path, i - 1, e.name || 'Halcyre Launch')[1])
      }
    }
  })
  it('sit within what the government says the field pays', () => {
    const l = engineer()
    const mid = (n: string, i: number) => aeroRow(l, 'aerospace', i, n)[1]
    // BLS, May 2025: $86,700 at the 10th percentile, $134,960 in the middle, $205,890 at the 90th
    expect(mid('Lockheed Martin', 0)).toBeGreaterThan(70000)
    expect(mid('Lockheed Martin', 0)).toBeLessThan(90000)
    expect(mid('Lockheed Martin', 2)).toBeGreaterThan(120000)
    expect(mid('Lockheed Martin', 4)).toBeLessThan(215000)
    expect(mid('SpaceX', 0)).toBeGreaterThan(mid('Lockheed Martin', 0))
    expect(mid('NASA', topStep(employerOf('NASA'), 'aerospace'))).toBeLessThan(mid('Lockheed Martin', 7))
  })
  it('live in cities where the work is, and four of those cities are only for a job', () => {
    const only = CITIES.filter(c => c.jobOnly).map(c => c.id).sort()
    expect(only).toEqual(['houston', 'huntsville', 'los_angeles', 'seattle'])
    expect(PICKABLE.some(c => only.includes(c.id))).toBe(false)
    for (const id of only) expect(AERO.employers.some(e => e.cities.includes(id)), id).toBe(true)
  })
  it('say where their ladder ends', () => {
    const e = employerOf('SpaceX')
    expect(ladderEnd(engineer('SpaceX', topStep(e, 'aerospace')))).toContain('SpaceX')
    expect(ladderEnd(engineer('SpaceX', 0))).toBeNull()
  })
})

describe('climbing', () => {
  it('never asks for a PE license', () => {
    for (const id of ['aerospace', 'aerospace_mgmt']) expect(JSON.stringify(careerById(id).levels)).not.toMatch(/"pe"|"fe"/)
    for (const name of ['Lockheed Martin', 'Boeing', 'NASA']) expect(promotionStanding(engineer(name, 2))!.standing.needs.map(n => n.label).join()).not.toMatch(/license|exam/i)
  })
  it('always says yes to somebody who meets the list', () => {
    for (const name of ['Northrop Grumman', 'Boeing', 'SpaceX', 'NASA']) {
      const l = engineer(name, 1)
      l.career.perf = 95
      l.career.exp.aerospace = 12
      l.career.hard = { aerospace: 12 }
      l.career.aero!.judge = 90
      l.career.aero!.clear.state = 'held'
      const up = promotionStanding(l)!
      expect(up.standing.status, `${name} ${JSON.stringify(up.standing.needs.filter(n => !n.ok))}`).toBe('ready')
      expect(perform(l, { t: 'askPromotion' })).toBeNull()
      sit(l)
      expect(l.career.job!.title, name).toContain(employerOf(name).titles[2])
    }
  })
  it('lets you go over to management and back, and it costs something each way', () => {
    const l = engineer('Boeing', 3)
    l.career.perf = 80
    expect(aeroMoves(l).find(m => m.id === 'lead')!.standing.status).toBe('ready')
    expect(perform(l, { t: 'aero', id: 'lead' })).toBeNull()
    expect(l.career.job!.careerId).toBe('aerospace_mgmt')
    expect(l.career.perf).toBeLessThan(80)
    const perf = l.career.perf
    expect(perform(l, { t: 'aero', id: 'bench' })).toBeNull()
    expect(l.career.job).toMatchObject({ careerId: 'aerospace', level: 3 })
    expect(l.career.perf).toBeLessThan(perf)
    l.career.aero!.away = 9
    perform(l, { t: 'aero', id: 'lead' })
    l.career.aero!.away = 9
    perform(l, { t: 'aero', id: 'bench' })
    expect(l.career.job!.level).toBe(2)
  })
  it('makes a healthy program and good judgment worth having', () => {
    const l = engineer('Boeing', 3)
    Object.assign(l.career.aero!.program!, { health: 35, stage: 1 })
    l.career.aero!.judge = 40
    const low = gateOdds(l)
    l.career.aero!.program!.health = 85
    l.career.aero!.judge = 85
    expect(gateOdds(l)).toBeGreaterThan(low + 0.2)
  })
})

describe('a security clearance', () => {
  it('looks at debt, credit, bankruptcy and arrests, and says so first', () => {
    const l = engineer()
    l.credit = 740
    expect(clearIssues(l)).toEqual([])
    expect(clearStanding(l).status).toBe('ready')
    l.money.card = 60000
    l.credit = 500
    l.money.bankruptAge = l.age - 1
    l.memory.flags.record = 1
    expect(clearIssues(l)).toEqual(['unpaid debt', 'bad credit', 'the bankruptcy', 'an arrest'])
    expect(clearStanding(l).needs.filter(n => !n.ok)).toHaveLength(4)
  })
  it('takes time, and the work above the door waits for it', () => {
    const l = engineer('Lockheed Martin', 2)
    clearCard(l)
    expect(perform(l, { t: 'choose', option: 'yes' })).toBeNull()
    expect(l.career.aero!.clear.state).toBe('waiting')
    expect(l.career.aero!.clear.until).toBeGreaterThan(l.turn)
    expect(promoNeeds(l, 3).some(n => !n.ok && n.label === 'Security clearance')).toBe(true)
    l.career.aero!.clear.state = 'held'
    expect(promoNeeds(l, 3).every(n => n.ok)).toBe(true)
    expect(promoNeeds(engineer('Boeing', 2), 3)).toEqual([])
  })
  it('gives somebody with nothing on the form an open door, even without one yet', () => {
    const l = engineer('Boeing', 3)
    l.credit = 740
    expect(aeroNeeds(l, { careerId: 'aerospace', level: 3, pool: 'aero_defense' }).every(n => n.ok)).toBe(true)
    l.memory.flags.record = 1
    expect(aeroNeeds(l, { careerId: 'aerospace', level: 3, pool: 'aero_defense' }).some(n => !n.ok)).toBe(true)
  })
})

describe('school', () => {
  it('lists the schools known for it, whatever state you are from', () => {
    const l = newLife({ ...worker({ seed: 7 }).setup, city: 'miami' }, 3)
    l.age = l.turn = 17
    const names = colleges(l).map(c => c.name)
    for (const n of ['Purdue University', 'MIT', 'Georgia Tech', 'University of Michigan', 'Embry-Riddle']) expect(names, n).toContain(n)
    expect(MAJORS.some(m => m.id === 'aerospace_engineering')).toBe(true)
    for (const id of ['mechanical_engineering', 'electrical_engineering', 'computer_engineering']) if (MAJORS.some(m => m.id === id)) expect(AERO.majors).toContain(id)
  })
  it('has a rocket team, Design/Build/Fly and a wind tunnel for the majors that use them, and a co-op', () => {
    const l = when('aerospace', [1, 2, 3], x => x.edu.current?.major === 'aerospace_engineering' && !x.pending.length)
    const clubs = clubsOpen(l).map(c => c.id)
    expect(clubs).toEqual(expect.arrayContaining(['rocket_team', 'dbf', 'wind_tunnel']))
    expect(internStanding(l, 'coop', 3.6).needs.map(n => n.label)).toEqual(['GPA', 'Network'])
    l.edu.current!.major = 'accounting'
    expect(clubsOpen(l).map(c => c.id)).not.toContain('rocket_team')
  })
})

describe('the stories', () => {
  const mine = EVENTS.filter(e => e.id.startsWith('aero_'))
  it('give every specialty at least six problems of its own', () => {
    const tracks = TRACKS.filter(t => t.careers.includes('aerospace'))
    expect(tracks).toHaveLength(11)
    for (const t of tracks) expect(mine.filter(e => e.when.track?.includes(t.id)).length, t.name).toBeGreaterThanOrEqual(6)
  })
  it('include at least three that run for years', () => {
    const names = new Set(mine.flatMap(e => (e.story ? [e.story.name] : [])))
    expect(names.size).toBeGreaterThanOrEqual(3)
  })
  it('never put a real company next to a crash, a cover-up or a lie', () => {
    const real = AERO.employers.flatMap(e => (e.name ? [e.name] : [])).concat(Object.values(NAMES.employers).flat()).filter(n => n.length > 3)
    for (const e of mine) for (const n of real) expect(new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(JSON.stringify(e)), `${e.id} names ${n}`).toBe(false)
    // Asked to skip a test, hide a log or sign something weak: only by somebody who does not exist
    const dirty = /skip the|cover.?up|hide|crash|lost a wheel|split open|broke up|came apart/i
    for (const e of mine) if (dirty.test(JSON.stringify(e)) && /\{employer\}/.test(JSON.stringify(e))) expect(e.when.aero?.kind ?? ['startup'], e.id).toEqual(['startup'])
  })
  it('explain only words the game can define', () => {
    for (const e of EVENTS) for (const w of e.terms ?? []) expect(AERO.terms.some(t => t.word === w), `${e.id} ${w}`).toBe(true)
    expect(new Set(AERO.terms.map(t => t.word)).size).toBe(AERO.terms.length)
  })
})

describe('money in rocket stock', () => {
  it('only sells when somebody is allowed to buy, and pays after tax', () => {
    const l = when('rocketeer', [1, 2, 3, 4], x => !x.pending.length && !!x.career.aero?.stock.some(s => s.value > 10000 && !employerOf(s.employer).stock?.open))
    const s = l.career.aero!.stock.find(x => x.value > 10000 && !employerOf(x.employer).stock?.open)!
    s.window = false
    expect(perform(l, { t: 'aero', id: `sell:${s.employer}` })).toMatch(/window/)
    s.window = true
    const cash = l.money.cash
    const worth = s.value
    expect(perform(l, { t: 'aero', id: `sell:${s.employer}` })).toBeNull()
    expect(l.money.cash - cash).toBeCloseTo(worth * 0.78, -1)
  })
})

describe('an astronaut', () => {
  it('can look up where the job goes', () => {
    const l = engineer('NASA', 3)
    l.career.job = { ...l.career.job!, careerId: 'astronaut', level: 0, title: 'Astronaut candidate', employer: 'NASA Johnson Space Center', pool: 'aero_gov' }
    expect(ladder(l, 'astronaut').map(r => [r.title, r.state])).toEqual([['Astronaut candidate', 'here'], ['Astronaut', 'next'], ['Senior astronaut', 'ahead']])
    expect(fieldOf('astronaut').name).toBe('Engineering')
    expect(branches(l, 'astronaut')).toEqual([])
  })
  it('can call a recruiter, who never offers a second astronaut office', () => {
    for (const want of ['pay', 'step', 'hours', 'city'] as const) for (const seed of [1, 2, 3]) {
      const l = engineer('NASA', 3, seed)
      l.career.job = { ...l.career.job!, careerId: 'astronaut', level: 0, title: 'Astronaut candidate', employer: 'NASA Johnson Space Center', pool: 'aero_gov' }
      l.career.expYears = 10
      expect(perform(l, { t: 'recruiter', want })).toBeNull()
      expect(l.career.openings.some(o => o.careerId === 'astronaut')).toBe(false)
    }
  })
})

describe('a whole life of it', () => {
  it('takes somebody who works hard past senior every time they stay with it', () => {
    let past = 0
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      let best = 0
      let years = 0
      playLife('aerospace', 'saver', seed, { drive: 'hard', onYear: l => { const j = l.career.job; if (j?.pool.startsWith('aero_')) { years++; best = Math.max(best, j.careerId === 'aerospace_mgmt' ? 4 + j.level : j.level) } } })
      if (years >= 20) { expect(best, `seed ${seed}`).toBeGreaterThanOrEqual(3); past++ }
    }
    expect(past).toBeGreaterThan(3)
  })
  it('pays by the city you work in', () => {
    const l = engineer('SpaceX', 1)
    expect(payBand(l, 'aerospace', 1, 'los_angeles')[1]).toBeGreaterThan(payBand(l, 'aerospace', 1, 'houston')[1])
    expect(kinds).toHaveLength(Object.keys(AERO.kinds).length)
  })
})
