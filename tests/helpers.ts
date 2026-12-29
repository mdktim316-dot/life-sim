import { newLife, type Action, type Life, type Setup } from '../src/engine'

export const gradSetup = (over: Partial<Setup> = {}): Setup => ({
  mode: 'grad', first: 'Test', last: 'Person', pronoun: 'she', city: 'chicago', wealth: 'middle', stats: { smarts: 65, discipline: 65, looks: 50, health: 55 }, major: 'accounting', schoolType: 'in_state', gpa: 3.5, cash: 3000, loans: 20000, carId: 'civic_2005', ...over,
})
export const teenSetup = (over: Partial<Setup> = {}): Setup => ({
  mode: 'eighteen', first: 'Test', last: 'Person', pronoun: 'he', city: 'chicago', wealth: 'middle', stats: { smarts: 60, discipline: 60, looks: 55, health: 60 }, path: 'college', apply: ['in_state', 'community'], major: 'accounting', ...over,
})
/** Someone with a job, no debts and nothing waiting on them. */
export function worker(o: { pay?: number; careerId?: string; level?: number; seed?: number; perf?: number } = {}): Life {
  const life = newLife(gradSetup({ loans: 0 }), o.seed ?? 5)
  life.pending = []
  life.money.loans = []
  life.money.studentPlan = 'standard'
  life.career.job = { careerId: o.careerId ?? 'public_tax', level: o.level ?? 0, title: 'Tax associate', employer: 'Deloot', pool: 'big_accounting', pay: o.pay ?? 75000, yearsAtLevel: 0, years: 0, startAge: 22, boss: 'Alex Rowe', stressShift: 0, specialty: null }
  life.career.perf = o.perf ?? 55
  return life
}
/** Answers the card in front of you with its first open option, or ages up. */
export const nextAction = (life: Life): Action =>
  life.pending.length ? { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id } : { t: 'age' }
