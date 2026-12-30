import { describe, expect, it } from 'vitest'
import { AERO, CITIES, EVENTS, MAJORS, NAMES, PICKABLE, TRACKS, careerById } from '../src/engine/data'
import { newLife, perform, type Life } from '../src/engine'
import { aeroMoves, aeroNeeds, aeroRow, aeroTitle, clearCard, clearIssues, clearStanding, employerOf, gateOdds, joinAero, ladderEnd, landAt, promoNeeds, ruleRow, stepsOf, titleNote, topStep } from '../src/engine/careers/aero'
import { branches, fieldOf, ladder } from '../src/engine/ladder'
import { graduationCard, openingStanding, payBand, refreshOpenings } from '../src/engine/systems/career'
import { upgrade } from '../src/save/format'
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
    const at = (name: string) => employerOf(name).ladder.map(s => s.title)
    expect(at('Lockheed Martin')).toEqual(['Associate Engineer', 'Engineer', 'Senior Engineer', 'Staff Engineer', 'Senior Staff Engineer', 'Principal Engineer', 'Engineering Fellow', 'Senior Fellow'])
    expect(at('Northrop Grumman').findIndex(t => /^Principal/.test(t))).toBe(2)
    expect(at('SpaceX')).toEqual(['Engineer, Level I', 'Engineer, Level II', 'Senior Engineer', 'Principal Engineer'])
    expect(at('NASA').join(' ')).toMatch(/GS-7.*GS-9.*GS-11.*GS-12.*GS-13.*GS-14.*GS-15/)
    // They do not match: not in length, not in words, not in years
    expect(new Set(AERO.employers.map(e => e.ladder.length)).size).toBeGreaterThan(3)
    expect(AERO.employers.filter(e => e.name).map(e => e.name).sort()).toEqual(['Blue Origin', 'Boeing', 'Boeing Defense', 'GE Aerospace', 'Lockheed Martin', 'NASA', 'Northrop Grumman', 'RTX', 'Rolls-Royce', 'SpaceX'])
    for (const e of AERO.employers) expect([e.lead.at(-1)!.title].flat().join(), e.id).toMatch(/Vice President|SES|Chief Technology/)
    expect(l.career.job!.title).toBe('Associate Engineer')
  })
  it('all have a pay row and a city for every step, and pay never goes down as you climb', () => {
    const l = engineer()
    for (const e of AERO.employers) {
      expect(e.cities.length, e.id).toBeGreaterThan(0)
      for (const path of ['aerospace', 'aerospace_mgmt'] as const) for (const [i, s] of stepsOf(e, path).entries()) {
        expect(aeroTitle(l, path, s.level, e.name || 'Halcyre Launch'), e.id).toBeTruthy()
        if (i) expect(aeroRow(l, path, s.level, e.name || 'Halcyre Launch')[1], `${e.id} ${i}`).toBeGreaterThan(aeroRow(l, path, stepsOf(e, path)[i - 1].level, e.name || 'Halcyre Launch')[1])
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

describe('changing companies', () => {
  const offers = (l: Life) => { refreshOpenings(l); return l.career.openings.filter(o => o.careerId === l.career.job!.careerId) }
  it('puts every company on the board, each at the step that fits you there', () => {
    const l = engineer('Lockheed Martin', 2)
    l.career.perf = 60
    const all = offers(l)
    expect(new Set(all.map(o => employerOf(o.employer).id)).size).toBe(10)
    const at = (id: string) => all.find(o => employerOf(o.employer).id === id)!
    // A Lockheed senior is five years up the ladder with three more behind them
    expect(at('northrop').title).toBe('Principal Engineer')
    expect(at('spacex').title).toBe('Senior Engineer')
    expect(at('nasa').title).toBe('Senior Engineer, GS-14')
    for (const o of all.filter(o => employerOf(o.employer).kind !== 'space')) expect(openingStanding(l, o).status, o.employer).toBe('ready')
    for (const o of all) expect(o.pay, o.employer).toBeGreaterThanOrEqual(l.career.job!.pay)
    const note = titleNote(l, at('northrop'))
    expect(note).toBe('Your record is worth about eight years in the field, and at Northrop Grumman that is where Principal Engineer sits, step 3 of 7.')
    expect(note.split('. ')).toHaveLength(1)
  })
  it('never moves you down or up more than your record, there and back again', () => {
    for (const a of AERO.employers) for (const b of AERO.employers) for (const path of ['aerospace', 'aerospace_mgmt'] as const) for (const s of stepsOf(a, path)) {
      const to = landAt(b, path, s.from)
      expect(to.from <= s.from || to === stepsOf(b, path)[0] || to.level === stepsOf(b, path)[0].level, `${a.id} ${s.level} to ${b.id}`).toBe(true)
      expect(ruleRow(b, path, to.level) <= Math.max(ruleRow(a, path, s.level), stepsOf(b, path)[0].level)).toBe(true)
    }
  })
  it('keeps managers in a seat that exists', () => {
    const l = engineer('Northrop Grumman', 4)
    l.career.perf = 80
    l.career.aero!.clear.state = 'held'
    Object.assign(l.career.job!, { careerId: 'aerospace_mgmt', level: 3, title: 'Director of Engineering 1' })
    for (const o of offers(l)) {
      expect(stepsOf(employerOf(o.employer), 'aerospace_mgmt').some(s => s.level === o.level), o.employer).toBe(true)
      expect(o.level).toBeLessThanOrEqual(3)
      expect(openingStanding(l, o).status, o.employer).toBe('ready')
    }
  })
  it('shows one company at a time', () => {
    const l = engineer('GE Aerospace', 3)
    expect(ladder(l, 'aerospace').filter(r => r.level !== null).map(r => r.title)).toEqual(employerOf('GE Aerospace').ladder.map(s => s.title))
    const other = ladder(l, 'aerospace', employerOf('SpaceX')).filter(r => r.level !== null)
    expect(other.map(r => r.title)).toEqual(employerOf('SpaceX').ladder.map(s => s.title))
    expect(other.filter(r => r.state === 'open')).toHaveLength(1)
  })
  it('asks a graduate for the type first, then the company', () => {
    const l = engineer()
    l.career.job = null
    l.career.aero = null
    l.career.exp = {}
    l.career.expYears = 0
    l.pending = []
    graduationCard(l)
    const card = l.pending[0]
    const type = card.options.find(o => o.id.startsWith('type:') && /Lockheed/.test(o.detail!))!
    expect(card.options.some(o => /Northrop/.test(o.label))).toBe(false)
    expect(perform(l, { t: 'choose', option: type.id })).toBeNull()
    expect(l.pending[0].options.map(o => o.label)).toContain('Lockheed Martin')
    expect(perform(l, { t: 'choose', option: 'back' })).toBeNull()
    expect(l.pending[0].title).toBe('What now?')
    perform(l, { t: 'choose', option: type.id })
    expect(perform(l, { t: 'choose', option: l.pending[0].options.find(o => o.label === 'RTX')!.id })).toBeNull()
    expect(l.career.job).toMatchObject({ employer: 'RTX', title: 'Engineer I' })
  })
})

describe('an old save', () => {
  const old = (job: object, more: (l: any) => void = () => {}) => { const l: any = structuredClone(engineer('Lockheed Martin', 2)); Object.assign(l.career.job, job); l.saveVersion = 29; more(l); return upgrade(l) }
  it('moves people at a company that is gone to the closest one, with the same pay', () => {
    for (const [name, title, level, kind, to] of [['L3Harris', 'Lead', 3, 'defense', 'RTX'], ['Honeywell', 'x', 4, 'commercial', 'GE Aerospace'], ['Stoke Space', 'x', 1, 'space', 'Blue Origin'], ['Rocket Lab', 'x', 4, 'space', 'SpaceX'], ['JPL', 'x', 2, 'gov', 'NASA Ames Research Center'], ['Textron Aviation', 'x', 0, 'commercial', 'Boeing']] as const) {
      const l = old({ employer: name, title, level, pool: `aero_${kind}`, pay: 163250 })
      const job = l.career.job!
      expect(job.employer, name).toBe(to)
      expect(job.pay, name).toBe(163250)
      expect(aeroTitle(l, job.careerId, job.level, job.employer), name).toBe(job.title)
      expect(l.log.at(-1)!.text, name).toContain('Your pay stayed the same')
    }
  })
  it('finds the same step on a ladder that changed, and the same seat upstairs', () => {
    expect(old({ employer: 'NASA Johnson Space Center', title: 'Aerospace Engineer, GS-9', level: 0, pool: 'aero_gov' }).career.job).toMatchObject({ level: 1, title: 'Aerospace Engineer, GS-9' })
    expect(old({ employer: 'NASA Johnson Space Center', title: 'Senior Engineer, GS-15', level: 5, pool: 'aero_gov' }).career.job!.title).toBe('Senior Engineer, GS-15')
    expect(old({ employer: 'GE Aerospace', title: 'Consulting Engineer', level: 5, pool: 'aero_commercial' }).career.job!.title).toBe('Consulting Engineer')
    expect(old({ careerId: 'aerospace_mgmt', title: 'Vice President of Engineering', level: 4 }).career.job!).toMatchObject({ level: 6, title: 'Vice President of Engineering' })
    expect(old({ careerId: 'aerospace_mgmt', title: 'Engineering Lead', level: 0 }).career.job!.title).toBe('Engineering Manager')
  })
  it('adds up the years in specialties that are one now, and pays out shares nobody trades', () => {
    const l = old({ employer: 'Relativity Space', title: 'x', level: 2, pool: 'aero_space' }, x => {
      x.career.track = 'aero_avionics'
      x.career.trackYears = { aero_avionics: 4, aero_gnc: 3, aero_missions: 2 }
      x.career.aero.stock = [{ employer: 'Relativity Space', value: 50000, window: false, flew: false }]
      x.money.cash = 1000
    })
    expect(l.career.track).toBe('aero_gnc')
    expect(l.career.trackYears).toEqual({ aero_gnc: 7, aero_test: 2 })
    expect(l.career.aero!.stock).toEqual([])
    expect(l.money.cash).toBe(1000 + 39000)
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
      expect(l.career.job!.title, name).toContain(employerOf(name).ladder[2].title)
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
  it('give every specialty at least ten problems of its own', () => {
    const tracks = TRACKS.filter(t => t.careers.includes('aerospace'))
    expect(tracks).toHaveLength(6)
    for (const t of tracks) expect(mine.filter(e => e.when.track?.includes(t.id)).length, t.name).toBeGreaterThanOrEqual(10)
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
    for (const e of EVENTS) expect((e.terms ?? []).length, e.id).toBeLessThanOrEqual(1)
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
