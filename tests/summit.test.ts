import { describe, expect, it } from 'vitest'
import { CAREERS, CHAINS, SPECIAL, careerById, plainTop } from '../src/engine/data'
import { seatsOf } from '../src/engine/chain'
import { jobTitle, promote } from '../src/engine/systems/career'
import { chainNow, contactsYear, meetCrew } from '../src/engine/systems/contacts'
import { promotionStanding } from '../src/engine/standing'
import { upgrade } from '../src/save/format'
import type { Contact } from '../src/engine'
import { hired } from './helpers'

const all = [...CAREERS, ...SPECIAL].filter(c => !c.selfEmployed)
/** Everything you could be called if you climbed any ladder in the game. */
const reachable = new Set(all.flatMap(c => c.levels.map(l => l.title.toLowerCase())))

describe('The jobs above you are jobs you can get', () => {
  it('every seat above a ladder is a step you can reach, or says why it is not', () => {
    for (const c of all) for (const r of CHAINS.careers[c.id].rungs) {
      if (r.t) expect(r.why, `${c.id}: ${JSON.stringify(r.t)}`).toMatch(/^[A-Z].{15,140}\.$/)
      else expect(careerById(r.c ?? c.id).levels[r.l], `${c.id} ${r.l}`).toBeTruthy()
    }
  })
  it('nobody who runs the place is out of reach', () => {
    const run = /managing partner|chief executive|operating officer|financial officer|vice president|superintendent of schools|general$|provost|dean/i
    for (const c of all) for (const r of CHAINS.careers[c.id].rungs) if (typeof r.t === 'string' && run.test(r.t)) expect(reachable.has(r.t.toLowerCase()), `${c.id}: ${r.t}`).toBe(true)
  })
  it('public accounting goes to managing partner', () => {
    for (const id of ['public_tax', 'public_audit', 'public_advisory']) {
      expect(careerById(id).levels.at(-1)!.title).toBe('Managing partner')
      const life = hired(id, 5)
      expect(chainNow(life)[0].title).toBe('Managing partner')
      Object.assign(life.career, { perf: 95, expYears: 25, hard: { accounting: 20 }, licenses: ['cpa'] })
      life.career.job!.yearsAtLevel = 9
      life.stats.reputation = 90
      const step = promotionStanding(life)!
      expect(step).toMatchObject({ title: 'managing partner', standing: { status: 'ready' } })
      expect(step.seat!.odds).toBeLessThan(0.2)
      promote(life)
      expect(life.career.job!.title).toBe('Managing partner')
      expect(chainNow(life).map(x => x.title)).toEqual(['Chair of the partner board'])
    }
  })
  it('a no this year is never a no for good', () => {
    const life = hired('public_tax', 5)
    life.career.job!.seat = { tries: 7, won: false }
    expect(promotionStanding(life)!.seat!.left).toBeGreaterThan(5)
  })
  it.each(all.filter(c => c.levels.some(l => l.summit)).map(c => c.id))('%s: every top seat asks for more than the one below, pays more and has a title', id => {
    const def = careerById(id)
    for (let l = plainTop(def) + 1; l < def.levels.length; l++) {
      const [lv, was] = [def.levels[l], def.levels[l - 1]]
      expect(lv.summit && lv.seat && lv.passed && lv.odds).toBeTruthy()
      expect(lv.pay[1]).toBeGreaterThan(was.pay[1])
      expect(was.minYears).toBeLessThan(90)
      const life = hired(id, l)
      expect(jobTitle(life, id, l, life.career.job!.specialty, 0, life.career.job!.employer)).toMatch(/^[A-Z]/)
      expect(seatsOf(life, id, life.career.job!.employer).every(s => s.title && s.pay > 0)).toBe(true)
    }
  })
  it('never leaves two people in the one seat', () => {
    for (let seed = 1; seed < 15; seed++) {
      const life = hired('public_tax', 4, seed)
      for (let y = 0; y < 25; y++) {
        life.age++; life.turn++; contactsYear(life)
        expect(life.contacts.filter(c => c.now && c.at === life.career.job!.employer && c.title === 'Managing partner').length).toBeLessThan(2)
      }
    }
  })
  it('an old save keeps its managing partner, now on the ladder', () => {
    const life = hired('public_tax', 5, 4)
    const boss = chainNow(life)[0] as Contact
    Object.assign(boss, { level: 5, seat: 'Managing partner', rel: 63 })
    const eng = { ...structuredClone(boss), id: 'eng', now: undefined, careerId: 'hardware_engineer', level: 4, title: 'Director of hardware engineering', seat: 'Director of hardware engineering' }
    delete (eng as Partial<Contact>).now
    life.contacts.push(eng as Contact)
    const file = JSON.parse(JSON.stringify(life))
    file.saveVersion = 38
    const next = upgrade(file)
    const now = next.contacts.find(c => c.id === boss.id)!
    expect(now).toMatchObject({ name: boss.name, rel: 63, level: 6, how: 'boss', title: 'Managing partner' })
    expect(now.seat).toBeUndefined()
    expect(next.contacts.find(c => c.id === 'eng')).toMatchObject({ careerId: 'tech_management', level: 1 })
    meetCrew(next)
    expect(next.career.job!.boss).toBe(boss.name)
  })
})
