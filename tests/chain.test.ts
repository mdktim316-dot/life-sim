import { describe, expect, it } from 'vitest'
import { type Contact, type Life } from '../src/engine'
import { CAREERS, CHAINS, SPECIAL, TRACKS, careerById, trackById } from '../src/engine/data'
import { chainOf, mainSeats, rowOf, seatFor, seatsAbove, seatsOf } from '../src/engine/chain'
import { aeroSpot, isAero } from '../src/engine/careers/aero'
import { answerLeap, employerName, jobTitle, payBand, promote, takeJob } from '../src/engine/systems/career'
import { chainNow, contactsYear, howWord, leapCard, meetCrew } from '../src/engine/systems/contacts'
import { stream } from '../src/engine/rng'
import { moveCost, pickTrack, trackStanding } from '../src/engine/systems/tracks'
import { upgrade } from '../src/save/format'
import { grad } from './helpers'

const all = [...CAREERS, ...SPECIAL].filter(c => !c.selfEmployed)
/** Somebody who starts this job today, on this level. */
export function hired(id: string, level = 0, seed = 5): Life {
  const life = grad({}, seed)
  life.age = life.turn = 30
  const def = careerById(id)
  life.career.licenses = ['cpa', 'physician', 'attorney']
  life.edu.specialty = 'pediatrics'
  const spot = isAero(id) ? aeroSpot(life, def, level, stream(life, 't')) : null
  const at = spot ? spot.level : level
  const specialty = id === 'medicine' ? 'pediatrics' : null
  const pool = def.levels[level].pool ?? def.pools[0].pool
  const employer = spot?.employer ?? (id.startsWith('pro_') ? 'the Dallas Cowboys' : id === 'astronaut' ? 'NASA Johnson Space Center' : id === 'coaching' ? 'Ohio State' : employerName(pool, life.city, stream(life, 'e')))
  takeJob(life, { careerId: id, level: at, title: jobTitle(life, id, at, specialty, 0, employer), employer, pool: spot?.pool.pool ?? pool, pay: Math.round(payBand(life, id, at, life.city, specialty, employer)[1]), city: life.city, stressShift: 0, specialty })
  return life
}
/** True for every direct boss in the game: over you, by the ladder and by the title. */
function sane(life: Life, note: string) {
  const job = life.career.job!
  const seats = seatsAbove(life, job.careerId, job.level, job.employer)
  const list = chainNow(life)
  expect(list.length, `${note}: nobody above`).toBeGreaterThan(0)
  expect(list.length, note).toBeLessThanOrEqual(6)
  expect(list.filter(c => c.how === 'boss'), note).toHaveLength(1)
  expect(list[0].how, note).toBe('boss')
  expect(job.boss, note).toBe(list[0].name)
  const held = list.map(c => seatFor(seats, c)?.i ?? -1)
  for (const [i, c] of list.entries()) {
    expect(held[i], `${note}: ${c.title} is not over ${job.title}`).toBeGreaterThan(-1)
    if (c.careerId === job.careerId && !c.seat) expect(c.level, `${note}: ${c.title}`).toBeGreaterThan(job.level)
    expect(c.title, note).not.toBe(job.title)
    expect(c.title, note).toMatch(/^[A-Z]/)
    expect(`${c.title}${c.at}${howWord(c)}`, note).not.toMatch(/undefined|null|[{}]/)
    expect(c.pay, note).toBeGreaterThan(0)
  }
  expect(held, note).toEqual([...held].sort((a, b) => a - b))
  expect(new Set(held).size, note).toBe(held.length)
  expect(new Set(list.map(c => c.title)).size, note).toBe(list.length)
}

describe('The people above you', () => {
  it.each(all.map(c => c.id))('%s has a real chain on every level, and it holds for thirty years', id => {
    const def = careerById(id)
    for (let level = 0; level < def.levels.length; level++) {
      // Basketball staffs have no step between assistant and top assistant
      if (id === 'coaching' && level === 2) continue
      const life = hired(id, level, 7 + level)
      const job = life.career.job!
      sane(life, `${id} ${level}`)
      expect(chainNow(life).length, `${id} ${level}`).toBeGreaterThanOrEqual(Math.min(2, seatsAbove(life, id, job.level, job.employer).filter(s => !s.rare).length))
      for (let y = 0; y < 30; y++) {
        life.age++
        life.turn++
        job.yearsAtLevel++
        contactsYear(life)
        sane(life, `${id} ${level} year ${y}`)
      }
    }
  })
  it.each(all.filter(c => !c.anywhere && c.id !== 'medicine' && c.id !== 'astronaut').map(c => c.id))('%s: climbing to the top never catches up with the boss', id => {
    for (const every of [1, 3]) {
      const life = hired(id, 0, 20 + every)
      for (let y = 0; y < 40; y++) {
        life.age++
        life.turn++
        const job = life.career.job!
        job.yearsAtLevel++
        if (y % every === 0) promote(life)
        life.pending = []
        contactsYear(life)
        sane(life, `${id}, a step every ${every}, year ${y}`)
      }
    }
  })
  it('starts under somebody who manages people, and once in a while under a senior', () => {
    const at = (id: string, level = 0) => Array.from({ length: 60 }, (_, i) => chainNow(hired(id, level, i + 1))[0].title)
    const share = (list: string[], t: string) => list.filter(x => x === t).length / list.length
    const tax = at('public_tax')
    expect(share(tax, 'Tax manager')).toBeGreaterThan(0.75)
    expect(share(tax, 'Senior tax associate')).toBeLessThan(0.25)
    expect(share(tax, 'Tax manager') + share(tax, 'Senior tax associate')).toBe(1)
    expect(share(at('nursing'), 'Nurse manager')).toBeGreaterThan(0.75)
    expect(share(at('teacher'), 'Principal')).toBeGreaterThan(0.75)
    expect(share(at('electrician'), 'Electrical foreman')).toBeGreaterThan(0.75)
    expect(share(at('medicine'), 'Attending physician')).toBe(1)
    expect(chainNow(hired('public_tax')).at(-1)!.title).toBe('Tax partner')
  })
  it('moves people up at about the usual pace, with the pay, and writes it down', () => {
    let steps = 0, years = 0
    for (let seed = 1; seed < 40; seed++) {
      const life = hired('public_tax', 1, seed)
      const under = structuredClone(life.contacts.find(c => c.how === 'peer')!)
      for (let y = 0; y < 8; y++) {
        const was = new Map(life.contacts.map(c => [c.id, { level: c.level, pay: c.pay, careerId: c.careerId, title: c.title }]))
        life.age++; life.turn++
        contactsYear(life)
        for (const c of life.contacts) {
          const w = was.get(c.id)
          if (!w || w.title === c.title) continue
          expect(c.pay).toBeGreaterThan(w.pay)
          expect(c.was!.at(-1)).toMatchObject({ title: w.title, to: life.age })
          expect(c.since).toBe(life.age)
        }
        const me = life.contacts.find(c => c.id === under.id)
        if (me) { years++; if (me.level > was.get(me.id)!.level) steps++ }
      }
    }
    // Two or three years at a level is the least, so about one step in every three to seven
    expect(years / steps).toBeGreaterThan(2.5)
    expect(years / steps).toBeLessThan(8)
  })
  it('lets peers pass you when you stall', () => {
    let passed = 0
    for (let seed = 1; seed < 20; seed++) {
      const life = hired('public_audit', 0, seed)
      for (let y = 0; y < 10; y++) { life.age++; life.turn++; contactsYear(life) }
      if (life.contacts.some(c => c.now && c.how === 'ahead' && c.level > 0)) passed++
    }
    expect(passed).toBeGreaterThan(6)
  })
  it('come new with a new company, and the old ones stay in your life with careers of their own', () => {
    const life = hired('public_tax', 2, 3)
    const old = life.contacts.map(c => c.id)
    takeJob(life, { careerId: 'industry_accounting', level: 3, title: 'Accounting manager', employer: 'Nike', pool: 'big_corporate', pay: 120000, city: life.city, stressShift: 0, specialty: null })
    sane(life, 'new company')
    const was = life.contacts.filter(c => old.includes(c.id))
    expect(was.length).toBe(old.length)
    expect(was.every(c => !c.now)).toBe(true)
    expect(life.contacts.filter(c => c.now).every(c => c.at === 'Nike')).toBe(true)
  })
  it('has nobody above a business of your own', () => {
    const life = hired('public_tax', 2, 3)
    life.career.job!.own = true
    meetCrew(life)
    expect(chainNow(life)).toHaveLength(0)
    expect(CHAINS.none).toBeTruthy()
  })
  it('comes to you with the job over your boss, and every answer works', () => {
    const outs = new Set<string>()
    for (let seed = 1; seed < 40; seed++) for (const option of ['take', 'aside', 'no']) {
      const life = hired('public_audit', 1, seed)
      const boss = chainNow(life)[0]
      if (boss.level !== 2) continue
      Object.assign(life.career, { perf: 95, effort: 'high' })
      life.career.job!.yearsAtLevel = 3
      leapCard(life, boss, 'Audit manager', 120000)
      const card = life.pending.at(-1)!
      expect(`${card.title}${card.text}${JSON.stringify(card.options)}`).not.toMatch(/\{\w+\}|undefined/)
      const rel = boss.rel
      answerLeap(life, option, boss.id)
      const now = life.contacts.find(c => c.id === boss.id)
      expect(life.career.job!.level).toBe(option === 'no' ? 1 : 2)
      if (option === 'take') {
        expect(now).toBeTruthy()
        expect(now!.now ? now!.how : 'gone').toMatch(/under|gone/)
        outs.add(now!.now ? 'stays' : 'leaves')
        outs.add(now!.rel < rel - 5 ? 'hurt' : 'fine')
      }
      sane(life, `leap ${option} ${seed}`)
    }
    expect([...outs].sort()).toEqual(['fine', 'hurt', 'leaves', 'stays'])
  })
  it('fixes a boss who fell behind in an old save, and keeps who they are', () => {
    const life = hired('public_tax', 2, 9)
    const old: Contact = { id: 'old', name: 'Priya Vaughn', pronoun: 'she', age: 35, rel: 71, trait: 'kind', skill: 70, happy: 60, careerId: 'public_tax', level: 1, title: 'Senior tax associate', at: life.career.job!.employer, pay: 90000, how: 'boss', met: { at: life.career.job!.employer, age: 23 }, now: true }
    life.contacts = [old]
    life.career.job!.boss = old.name
    const file = JSON.parse(JSON.stringify(life))
    file.saveVersion = 35
    const next = upgrade(file)
    sane(next, 'old save')
    const boss = next.contacts.find(c => c.id === 'old')!
    expect(boss).toMatchObject({ name: 'Priya Vaughn', rel: 71, how: 'boss', title: 'Senior tax manager' })
    expect(boss.pay).toBeGreaterThan(90000)
    expect(chainNow(next).length).toBeGreaterThanOrEqual(3)
  })
  it('lists a seat for every row it could need', () => {
    const life = hired('public_tax')
    expect(seatsOf(life, 'public_tax', 'Deloitte').map(s => s.title)).toContain('Managing partner')
    expect(rowOf('public_tax', 3, 'Deloitte')).toBe(3)
    expect(chainOf('nursing').leads).toBe(2)
  })
})

it('starting over in a new specialty gives you a boss close to your new level', () => {
  let checked = 0
  for (let seed = 1; seed < 9; seed++) {
    const life = hired('public_tax', 2, seed)
    const job = life.career.job!
    life.career.track = 'mna_tax'
    life.career.trackYears.mna_tax = 12
    life.career.exp.accounting = 12
    // The only people left over you are far up the ladder
    for (const c of chainNow(life)) if (c.level < 4) delete c.now
    meetCrew(life)
    const other = TRACKS.find(t => t.family === trackById('mna_tax')?.family && moveCost(life, t).down && trackStanding(life, t).status === 'ready')
    if (!other) continue
    expect(pickTrack(life, other.id, false)).toBeNull()
    checked++
    const seats = seatsAbove(life, job.careerId, job.level, job.employer)
    expect(job.level).toBe(1)
    expect(chainNow(life).find(c => c.how === 'boss')!.level).toBe(mainSeats(seats)[0].level)
    sane(life, 'after a new specialty')
  }
  expect(checked).toBeGreaterThan(0)
})
