// What the people in your family have put away and owe. The same numbers a child starts with if you play on as them.
import { FIRMS, HEIRS, LOVE } from '../data'
import { valueOf } from '../firms'
import { hash, Rng } from '../rng'
import type { Person } from '../types'
import { clamp, round } from '../util'
import { traitOf } from './people'

const H = HEIRS
/** The age their working years began, by how far they went in school. */
const began = (p: Person) => (p.kid ? (p.kid.college ? H.start.graduate : p.kid.degree ? H.start.degree : H.start.none) : H.start.degree)
/** firm is what their business is worth, once its loan is paid. */
export interface Worth { saved: number; debt: number; net: number; firm: number }
/** An estimate from their pay, their years of work, their habits and the loans you know about. */
export function worthOf(p: Person): Worth {
  const own = Math.round(p.kid?.saved ?? 0)
  if (p.age < 18) return { saved: own, debt: 0, net: own, firm: 0 }
  const rng = new Rng(hash(`worth|${p.id}|${p.name}`))
  const t = traitOf(p)
  const habit = LOVE.habits[(['saver', 'even', 'spender'] as const)[rng.weighted([0, 1, 2], i => t.habit[i])]]
  const now = (p.work ?? p.atHome?.job ?? p.was)?.pay ?? 0
  // Taking over a big business does not rewrite the years before it
  const pay = p.kid?.firm ? Math.min(now, FIRMS.kin.most) : now
  const years = pay ? Math.max(0, Math.min(p.kid?.retiredAt ?? p.age, H.start.stop) - began(p)) : 0
  const saved = round(pay * H.save.share * years * habit.save * rng.range(H.save.luck[0], H.save.luck[1]), 100) + own
  const left = p.kid?.school ? 1 : clamp(1 - years / H.loanYears, 0, 1)
  const debt = p.kid?.debt ? round(p.kid.debt * left, 100) : 0
  const mine = p.kid?.firm
  const firm = mine?.owns ? Math.max(0, valueOf(mine.owns, 60) - (mine.debt ?? 0)) : 0
  return { saved, debt, firm, net: saved - debt + firm }
}
/** Family whose money you would have a feel for. A spouse shares yours, parents keep theirs to themselves, and somebody whose last job nobody wrote down stays a question. */
export const knowsWorth = (p: Person) => p.age >= 18 && !!(p.kid || p.work || p.atHome || p.was) && ['child', 'childlaw', 'grandchild', 'sibling'].includes(p.role)
