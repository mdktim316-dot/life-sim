import { newLife, perform, type Action, type Life, type Setup } from '../src/engine'

export const babySetup = (over: Partial<Setup> = {}): Setup => ({
  first: 'Test', last: 'Person', pronoun: 'she', city: 'chicago', wealth: 'middle', stats: { happiness: 60, health: 70, smarts: 65, looks: 50 }, ...over,
})
/** A 22-year-old with an accounting degree and nothing waiting on them. */
export function grad(over: Partial<Setup> = {}, seed = 5): Life {
  const life = newLife(babySetup(over), seed)
  life.age = life.turn = 22
  life.edu.level = 'bachelor'
  life.edu.credits = 120
  life.edu.hsGpa = 3.5
  life.edu.degrees.push({ level: 'bachelor', schoolName: 'University of Illinois', schoolType: 'in_state', major: 'accounting', gpa: 3.5, age: 22 })
  life.stats.discipline = 60
  life.housing = 'roommates'
  life.money.cash = 3000
  return life
}
/** Someone with a job and no debts. */
export function worker(o: { pay?: number; careerId?: string; level?: number; seed?: number; perf?: number } = {}): Life {
  const life = grad({}, o.seed ?? 5)
  life.money.studentPlan = 'standard'
  life.career.job = { careerId: o.careerId ?? 'public_tax', level: o.level ?? 0, title: 'Tax associate', employer: 'Deloitte', pool: 'big_accounting', pay: o.pay ?? 75000, yearsAtLevel: 0, years: 0, startAge: 22, boss: 'Alex Rowe', stressShift: 0, specialty: null }
  life.career.perf = o.perf ?? 55
  return life
}
/** Answers the card in front of you with its first open option, or ages up. */
export const nextAction = (life: Life): Action =>
  life.pending.length ? { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id } : { t: 'age' }
/** Sits through an interview with the same answer every time: 'yes' is right, 'a' is wrong, 'skip' goes by the record. */
export function sit(life: Life, answer: 'yes' | 'a' | 'skip' = 'skip') {
  for (let i = 0; life.pending[0]?.kind === 'interview' && i < 3; i++) { const e = perform(life, { t: 'choose', option: answer }); if (e) throw new Error(e) }
}
/** A private student loan of this size, already being paid back. */
export const newLoan = (balance: number): Life['money']['loans'][number] => ({ id: 'ln1', kind: 'private', name: 'Private student loan', original: balance, balance, rate: 0.08, months: 120, monthsLeft: 120, payment: balance * 0.0121, interestPaid: 0, status: 'repay', missed: 0 })
