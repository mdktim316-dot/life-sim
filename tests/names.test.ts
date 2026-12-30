import { describe, expect, it } from 'vitest'
import { EVENTS, NAMES, PICKABLE, STATE_SCHOOLS, knownFor } from '../src/engine/data'
import { newLife } from '../src/engine'
import { colleges, gradSchools } from '../src/engine/systems/school'
import { payBand } from '../src/engine/systems/career'
import { renamed } from '../src/save/format'
import { babySetup, grad } from './helpers'

const at17 = (city: string, home = city) => {
  const life = newLife(babySetup({ city: home }), 12)
  life.city = city
  life.age = life.turn = 17
  return life
}
describe('schools', () => {
  it('list both big Indiana schools at in-state prices for someone who grew up there', () => {
    const list = colleges(at17('indianapolis')).filter(c => c.programId === 'in_state')
    expect(list.map(c => [c.name, c.known])).toEqual([['Indiana University', 'business'], ['Purdue University', 'engineering and aerospace']])
    expect(colleges(at17('denver', 'indianapolis')).filter(c => c.programId === 'in_state').map(c => c.name)).toContain('Purdue University')
    const older = at17('denver', 'indianapolis')
    older.age = 30
    expect(colleges(older).filter(c => c.programId === 'in_state').map(c => c.name)).not.toContain('Purdue University')
  })
  it('cover every state, with one open to most students everywhere you can live', () => {
    expect(new Set(STATE_SCHOOLS.map(s => s.state)).size).toBe(50)
    for (const c of PICKABLE) {
      const list = colleges(at17(c.id))
      expect(list.filter(x => x.programId === 'in_state' && x.gpa <= 3 && x.sat <= 1080).length, c.name).toBeGreaterThan(0)
      expect(list.filter(x => x.programId === 'out_state' && !x.far)).toHaveLength(3)
      expect(new Set(list.map(x => x.id)).size).toBe(list.length)
      expect(gradSchools(at17(c.id))[0].name).toBeTruthy()
    }
  })
  it('pay a little more early on when you study what the school is known for', () => {
    expect(knownFor('Indiana University', 'accounting')).toBe(true)
    expect(knownFor('Purdue University', 'accounting')).toBe(false)
    const life = grad()
    life.edu.degrees[0].schoolName = 'Purdue University'
    const plain = payBand(life, 'public_tax', 0, 'chicago')[1]
    life.edu.degrees[0].schoolName = 'Indiana University'
    expect(payBand(life, 'public_tax', 0, 'chicago')[1] / plain).toBeCloseTo(1.03)
  })
})

describe('names', () => {
  it('swap the old parody names for the real ones, and leave people alone', () => {
    expect(renamed({ a: ['Deloot', 'in_state|University of Illinoise', 'Marta Browne', 'ivy|Browne'], b: 'You started at J.P. Moregain. You worked at Lows. Lows and highs.' })).toEqual({ a: ['Deloitte', 'in_state|University of Illinois', 'Marta Browne', 'ivy|Brown'], b: "You started at JPMorgan. You worked at Lowe's. Lows and highs." })
  })
  it('keep real places out of every story about wrongdoing', () => {
    const dirty = /mailbox store|not six|insider|you have been served|investigat|lawsuit|sued|fraud|embezzl|bribe|cover.?up|malpractice/i
    const real = [...Object.values(NAMES.employers).flat(), ...Object.values(NAMES.local).flatMap(l => [...l.hospital, ...l.corporate])]
    for (const e of EVENTS) {
      const text = JSON.stringify(e)
      if (!dirty.test(text)) continue
      expect(text, e.id).not.toMatch(/\{employer\}/)
      for (const name of real) if (name.length > 4) expect(text.includes(name), `${e.id} names ${name}`).toBe(false)
    }
  })
})
