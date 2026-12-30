import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newLife, SAVE_VERSION, step } from '../src/engine'
import { playLife } from '../sim/bots'
import { birthSetup, pack, toPast, unpack, upgrade } from '../src/save/format'
import { babySetup, nextAction } from './helpers'

describe('saves', () => {
  it('come back exactly as they left', () => {
    let life = newLife(babySetup(), 9)
    for (let i = 0; i < 40; i++) life = step(life, nextAction(life)).state
    expect(unpack(pack(life))).toEqual(life)
  })
  it('refuse files that are not saves, are broken, or come from the future', () => {
    expect(() => unpack('hello')).toThrow('not a saved life')
    expect(() => unpack('{"a":1}')).toThrow('not a saved life')
    expect(() => unpack('{"app":"life-sim","life":{"saveVersion":1}}')).toThrow('missing parts')
    expect(() => upgrade({ ...newLife(babySetup(), 9), saveVersion: SAVE_VERSION + 1 })).toThrow('newer version')
  })
  it('keep the ending when a life is filed away', () => {
    const past = toPast(playLife('retail', 'saver', 3))
    expect(past.score).toBe(past.summary.score)
    expect(past.snapshots.length).toBeGreaterThan(5)
  })
  it('turn an old start into a birth start, so the same setup can be played again', () => {
    const old = { mode: 'grad', first: 'A', last: 'B', pronoun: 'she', city: 'miami', wealth: 'comfortable', stats: { smarts: 70, discipline: 50, looks: 40, health: 60 }, major: 'finance' }
    const setup = birthSetup(old)
    expect(setup.wealth).toBe('upper')
    expect(newLife(setup, 4).age).toBe(0)
    expect(birthSetup(setup)).toEqual(setup)
  })
  // Old saves have to open forever. There is one real save per version in tests/fixtures.
  // When SAVE_VERSION goes up, add the next one with `npx tsx scripts/make-fixture.ts`. Never edit the old ones.
  it.each(Array.from({ length: SAVE_VERSION }, (_, i) => i + 1))('still open and play from version %i', version => {
    let life = unpack(readFileSync(new URL(`./fixtures/save-v${version}.json`, import.meta.url), 'utf8'))
    expect(life.saveVersion).toBe(SAVE_VERSION)
    for (let i = 0; i < 400 && !life.dead; i++) {
      const r = step(life, nextAction(life))
      expect(r.error).toBeUndefined()
      life = r.state
    }
    expect(life.dead).not.toBeNull()
  })
})

describe('engineers from before every kind had a ladder', () => {
  const old = JSON.parse(readFileSync('tests/fixtures/save-v25.json', 'utf8')).life
  it('keep their level, pay and employer in the kind they studied', () => {
    for (const [major, track, id] of [['civil_engineering', null, 'civil_engineer'], ['electrical_engineering', null, 'electrical_engineer'], ['computer_engineering', null, 'hardware_engineer'], ['aerospace_engineering', 'water', 'civil_engineer'], ['mechanical_engineering', 'car_design', 'mechanical_engineer']] as const) {
      const life = structuredClone(old)
      life.pending = []
      life.edu.degrees = [{ level: 'bachelor', schoolName: 'Purdue University', schoolType: 'out_state', major, gpa: 3.4, age: 22 }]
      Object.assign(life.career.job, { careerId: 'engineering', level: 2, title: 'Senior engineer', employer: 'Jacobs', pay: 131000 })
      life.career.track = track
      life.career.exp = { engineering: 9 }
      life.memory.flags.held_engineering = 2
      const now = upgrade(life)
      expect(now.career.job).toMatchObject({ careerId: id, level: 2, employer: 'Jacobs', pay: 131000 })
      expect(now.memory.flags[`held_${id}`]).toBe(2)
      expect(JSON.stringify(now)).not.toContain('"careerId":"engineering"')
      expect(step(now, { t: 'age' }).error).toBeUndefined()
    }
  })
})
