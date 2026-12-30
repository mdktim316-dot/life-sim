import { AERO, LOCKS, trackById, type Lock } from './data'
import type { Life } from './types'
import { aeroKind, aeroMoves } from './careers/aero'
import { canSitCpa, cpaDone } from './careers/accounting'
import { allFirms } from './firms'
import { ownsBudget } from './systems/budget'
import { canPlay } from './systems/sport'
import { hasScene } from './systems/social'
import { planKids } from './systems/kids'
import { canChooseStudy, clubsOpen, schoolChoices } from './systems/school'
import { mateOf } from './systems/people'
import { inline } from './util'

export const lockById = (id: string): Lock => LOCKS.find(l => l.id === id)!
const student = (life: Life) => !!life.edu.k12 || !!life.edu.current
const saved = (life: Life) => { const m = life.money; return m.cash + m.brokerage + m.k401 + m.roth }
/** What opens each one, past an age. The words are in locks.json. */
const OPEN: Record<string, (life: Life) => boolean> = {
  job: life => !!life.career.job || (life.career.retired && !student(life)),
  team: life => !!life.sport.team && student(life),
  coworkers: life => life.contacts.length > 0,
  resume: life => life.age >= 18 || life.career.history.length > 0 || (life.career.parts?.length ?? 0) > 0 || !!life.career.part,
  budget: ownsBudget,
  business: life => allFirms(life).length > 0,
  holding: life => !!life.holding,
  loans: life => life.age >= 18 || life.money.loans.length > 0 || life.money.card > 0,
  college529: life => planKids(life).length > 0,
  bankruptcy: life => { const m = life.money; const owed = m.card + m.loans.filter(l => l.kind === 'personal' || l.kind === 'medical').reduce((a, l) => a + l.balance, 0); return owed > 5000 && owed > (life.career.job?.pay ?? 0) * 0.4 },
  wedding: life => mateOf(life)?.role === 'fiance',
  children: life => life.age >= 21 || (life.age >= 18 && !!mateOf(life) && life.love.together),
  matchmaker: life => life.age >= 21 && life.love.matched !== life.turn,
  study: canChooseStudy,
  popularity: hasScene,
  clubs: life => clubsOpen(life).length > 0,
  teams: canPlay,
  sat: life => life.edu.k12?.stage === 'high' && life.age >= 15,
  schools: life => schoolChoices(life).length > 0,
  major: life => life.edu.current?.level === 'bachelor',
  interns: life => life.edu.current?.level === 'bachelor',
  retire: life => life.age >= 50 || saved(life) >= 750000,
  cpa: life => canSitCpa(life) || cpaDone(life),
}
/** How to open something, in one line. Null once it is open. */
export function lockOn(life: Life, id: string): string | null {
  const l = lockById(id)
  if ((l.age === undefined || life.age >= l.age) && (OPEN[id]?.(life) ?? true)) return null
  return l.need ?? `Turn ${l.age}.`
}
/** Aerospace moves this life can't make yet, and what each one waits for. */
export function aeroLocked(life: Life): { id: string; name: string; detail: string; need: string }[] {
  const job = life.career.job
  const has = new Set(aeroMoves(life).map(m => m.id))
  const M = AERO.moves
  const out: ReturnType<typeof aeroLocked> = []
  const add = (id: 'lead' | 'clear' | 'tps' | 'astronaut') => { if (!has.has(id)) out.push({ id, name: M[id].name, detail: M[id].detail, need: lockById(`aero_${id}`).need!.replace('{n}', String(M.astronaut.years)).replace('flight test', inline(trackById('aero_test').name)) }) }
  if (!job || !life.career.aero || job.careerId === 'astronaut') return out
  if (job.careerId === 'aerospace') add('lead')
  if (aeroKind(life) !== 'defense' && life.career.aero.clear.state !== 'held') add('clear')
  if (!life.career.licenses.includes('tps') && !life.career.aero.school) add('tps')
  if (life.age <= M.astronaut.age[1]) add('astronaut')
  return out
}
