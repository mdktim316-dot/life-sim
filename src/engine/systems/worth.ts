// What the people in your family have put away and owe. The same numbers a child starts with if you play on as them.
import { HEIRS, LOVE } from '../data'
import { hash, Rng } from '../rng'
import type { Person } from '../types'
import { clamp, round } from '../util'
import { traitOf } from './people'

const H = HEIRS
/** The age their working years began, by how far they went in school. */
const began = (p: Person) => (p.kid ? (p.kid.college ? H.start.graduate : p.kid.degree ? H.start.degree : H.start.none) : H.start.degree)
export interface Worth { saved: number; debt: number; net: number }
/** An estimate from their pay, their years of work, their habits and the loans you know about. */
export function worthOf(p: Person): Worth {
  const own = Math.round(p.kid?.saved ?? 0)
  if (p.age < 18) return { saved: own, debt: 0, net: own }
  const rng = new Rng(hash(`worth|${p.id}|${p.name}`))
  const t = traitOf(p)
  const habit = LOVE.habits[(['saver', 'even', 'spender'] as const)[rng.weighted([0, 1, 2], i => t.habit[i])]]
  const pay = (p.work ?? p.atHome?.job ?? p.was)?.pay ?? 0
  const years = pay ? Math.max(0, Math.min(p.kid?.retiredAt ?? p.age, H.start.stop) - began(p)) : 0
  const saved = round(pay * H.save.share * years * habit.save * rng.range(H.save.luck[0], H.save.luck[1]), 100) + own
  const left = p.kid?.school ? 1 : clamp(1 - years / H.loanYears, 0, 1)
  const debt = p.kid?.debt ? round(p.kid.debt * left, 100) : 0
  return { saved, debt, net: saved - debt }
}
/** Family whose money you would have a feel for. A spouse shares yours, parents keep theirs to themselves, and somebody whose last job nobody wrote down stays a question. */
export const knowsWorth = (p: Person) => p.age >= 18 && !!(p.kid || p.work || p.atHome || p.was) && ['child', 'childlaw', 'grandchild', 'sibling'].includes(p.role)
