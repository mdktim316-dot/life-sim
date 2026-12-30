import { describe, expect, it } from 'vitest'
import { GRAD_PROGRAMS } from '../src/engine/data'
import { condNeeds } from '../src/engine/standing'
import type { Degree, EduLevel, Life } from '../src/engine/types'
import { eduName } from '../src/ui/format'
import { grad } from './helpers'

const withDegrees = (level: EduLevel, ...list: [Degree['level'], string, string, string | null][]): Life => {
  const life = grad()
  life.edu.k12 = null
  life.edu.level = level
  life.edu.degrees = list.map(([level, schoolType, schoolName, major]) => ({ level, schoolType, schoolName, major, gpa: 3.5, age: 22 }))
  return life
}

describe('the name of your highest degree', () => {
  it('says what it is and where it is from', () => {
    const ba: [Degree['level'], string, string, string] = ['bachelor', 'in_state', 'Purdue', 'accounting']
    expect(eduName(withDegrees('bachelor', ba))).toBe("Bachelor's in accounting, Purdue")
    expect(eduName(withDegrees('professional', ba, ['professional', 'aero_phd', 'MIT', null]))).toBe('Aerospace PhD, MIT')
    expect(eduName(withDegrees('professional', ba, ['professional', 'med', 'Indiana University', null], ['certificate', 'flight', 'X', null]))).toBe('Medical degree, Indiana University')
    const law = withDegrees('professional', ba, ['professional', 'law', 'Harvard', null], ['master', 'mba', 'Y', null])
    expect(eduName(law)).toBe('Law degree, Harvard')
    expect(condNeeds(law, { edu: ['bachelor', 'master', 'professional'] })[0].have).toBe('Law degree, Harvard')
  })
  it('falls back to the level, and every program has a name', () => {
    expect(eduName(withDegrees('hs'))).toBe('High school diploma')
    expect(eduName(withDegrees('professional'))).toBe('Doctorate or professional degree')
    for (const p of GRAD_PROGRAMS) expect(p.level === 'certificate' || !!p.degree, p.id).toBe(true)
  })
})
