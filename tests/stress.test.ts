import { expect, it } from 'vitest'
import { step } from '../src/engine'
import { bodyYear, deathCheck, stressWarning } from '../src/engine/systems/body'
import { worker } from './helpers'

it('warns before critical health, lets me ease up and warns again if things worsen', () => {
  const l = worker()
  l.stats.health = 39
  l.stats.stress = 85
  l.career.effort = 'high'
  expect(stressWarning(l)).toBe(true)
  const next = step(l, { t: 'choose', option: 'ease' }).state
  expect(next.career.effort).toBe('mid')
  expect(next.freeTime).toBe('rest')
  expect(stressWarning(next)).toBeUndefined()
  next.stats.health = 18
  expect(stressWarning(next)).toBe(true)
  expect(next.pending[0].title).toContain('critical')
})

it('avoids a sudden death cliff at one health and limits excess risk on warning turns', () => {
  const l = worker()
  l.turn = l.age = 60
  let deaths = 0, warned = 0
  for (l.seed = 1; l.seed <= 1000; l.seed++) {
    l.stats.health = 1
    if (deathCheck(l)) deaths++
    if (deathCheck(l, true)) warned++
  }
  expect(deaths).toBeLessThan(150)
  expect(warned).toBeLessThan(deaths)
  expect(warned).toBeGreaterThan(0)
})

it('buffers strain on comfortable and lavish budgets without eliminating burnout', () => {
  function year(lifestyle: 'normal' | 'comfortable' | 'lavish') {
    const life = worker()
    life.lifestyle = lifestyle
    life.career.job!.stressShift = 60
    life.stats.stress = 100
    life.memory.flags.hot_years = 2
    bodyYear(life)
    expect(life.memory.flags.burned).toBe(life.turn)
    return life.stats.health
  }
  expect(year('comfortable')).toBeGreaterThan(year('normal'))
  expect(year('lavish')).toBeGreaterThan(year('normal'))
})
